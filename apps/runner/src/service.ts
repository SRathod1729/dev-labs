import { spawn, spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { isIPv4 } from 'node:net';
import type { LanguageId, ServiceRequest, ServiceSpec } from '@dev-labs/shared/labs';
import { runtimes } from './languages.ts';
import { acceptableFiles, Capture, docker, dockerArgs, encodeRunInput, hardening, kill, runEnv } from './sandbox.ts';

export const serviceLimits = {
  /** Time for the service to compile and start listening. */
  startSeconds: 30,
  /** Hard stop for the whole run: start-up, requests, and load test. */
  wallSeconds: 120,
  probeOutputBytes: 512 * 1024,
};

const probeImage = 'dev-labs/probe:1';

export type ServiceVerdict = 'ok' | 'wrong_answer' | 'target_missed' | 'compile_error' | 'runtime_error' | 'system_error';

export type RequestResult = {
  name: string; method: string; path: string; hidden: boolean; status: number;
  location?: string; body?: string; latencyMs: number; ok: boolean; problem?: string;
};
export type LoadResult = { requests: number; errors: number; p50Ms: number; p95Ms: number; p99Ms: number; achievedRps: number; problem?: string };
export type ServiceReport = {
  listening: boolean;
  startupMs: number;
  results: RequestResult[];
  load?: LoadResult & { targetP95Ms: number; maxErrorRate: number; passed: boolean };
};

export type ServiceRunResult = {
  verdict: ServiceVerdict;
  stdout: string;
  stderr: string;
  exitCode: null;
  durationMs: number | null;
  truncated: boolean;
  report: ServiceReport | null;
};

export type ServiceRunRequest = {
  id?: string;
  language: LanguageId;
  files: Record<string, string>;
  entry: string;
  spec: ServiceSpec;
  /** Extra requests after the samples; empty for Run, the hidden tests for Submit. */
  hidden: readonly ServiceRequest[];
  load: boolean;
};

function dockerCommand(args: string[]) {
  return spawnSync(docker, args, { encoding: 'utf8', windowsHide: true, timeout: 5000 });
}

function isRunning(name: string) {
  const result = spawnSync(docker, ['inspect', '-f', '{{.State.Running}}', name], { encoding: 'utf8', windowsHide: true, timeout: 2000 });
  return result.status === 0 && result.stdout.trim() === 'true';
}

/** Hidden tests report only their name and verdict, never what was sent or returned. */
function redact(result: RequestResult): RequestResult {
  if (!result.hidden) return result;
  return { name: result.name, method: '', path: '', hidden: true, status: 0, latencyMs: 0, ok: result.ok,
    problem: result.ok ? undefined : 'This hidden test failed. Check the requirements it names.' };
}

/**
 * Start the learner's HTTP service in a sandbox and test it with the probe.
 * Linux containers share a loopback namespace. gVisor sandboxes use a private
 * internal bridge with no host gateway, since their loopback stacks are separate.
 */
export async function runService(request: ServiceRunRequest): Promise<ServiceRunResult> {
  const fail = (stderr: string): ServiceRunResult => ({ verdict: 'system_error', stdout: '', stderr, exitCode: null, durationMs: null, truncated: false, report: null });
  if (!runtimes[request.language] || !acceptableFiles(request.files, request.entry)) return fail('This run has files the runner does not accept.');

  const id = request.id ?? randomUUID();
  const service = `dev-labs-svc-${id}`;
  const probe = `dev-labs-probe-${id}`;
  const network = process.env.RUNNER_DOCKER_RUNTIME === 'runsc' ? `dev-labs-net-${id}` : undefined;
  const mark = `__DEVLABS_${randomBytes(12).toString('hex')}__`;
  try {
    if (network) {
      const created = dockerCommand(['network', 'create', '--driver', 'bridge', '--internal', '--ipv6=false',
        '--opt', 'com.docker.network.bridge.gateway_mode_ipv4=isolated', '--label', 'dev-labs.service=1', network]);
      if (created.status !== 0) return fail('Could not create the isolated service network.');
    }
    const env = runEnv(request.language, request.entry, mark, serviceLimits.wallSeconds, { PORT: String(request.spec.port) });
    let outputExceeded = false;
    const stopForOutput = () => {
      if (outputExceeded) return;
      outputExceeded = true;
      kill(probe);
      kill(service);
    };
    const stdout = new Capture(stopForOutput);
    const stderr = new Capture(stopForOutput);
    const serviceProcess = spawn(docker, dockerArgs(service, runtimes[request.language].image, env, network), { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    serviceProcess.stdin.on('error', () => {});
    serviceProcess.stdin.end(encodeRunInput(request.files));
    serviceProcess.stdout.on('data', chunk => stdout.push(chunk));
    serviceProcess.stderr.on('data', chunk => stderr.push(chunk));
    let serviceExited = false;
    const serviceDone = new Promise<void>(resolve => {
      serviceProcess.on('error', () => { serviceExited = true; resolve(); });
      serviceProcess.on('close', () => { serviceExited = true; resolve(); });
    });
    const wall = setTimeout(() => { kill(probe); kill(service); }, serviceLimits.wallSeconds * 1000);

    // The probe can only join the service's network once the container exists.
    const started = Date.now();
    // Allow as long as the service may take to listen: a busy Docker host can be slow to start containers.
    while (!outputExceeded && !serviceExited && !isRunning(service) && Date.now() - started < serviceLimits.startSeconds * 1000) await new Promise(resolve => setTimeout(resolve, 150));

    let probeOutput = '';
    let systemProblem = '';
    if (!outputExceeded && !serviceExited && isRunning(service)) {
      const inspected = network && dockerCommand(['inspect', '-f', '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}', service]);
      const host = inspected ? inspected.stdout?.trim() : '127.0.0.1';
      if (!host || !isIPv4(host)) {
        clearTimeout(wall);
        return fail('Could not resolve the service sandbox address.');
      }
      const plan = {
        host,
        port: request.spec.port,
        waitSeconds: serviceLimits.startSeconds,
        requests: [...request.spec.samples, ...request.hidden.map(test => ({ ...test, hidden: true }))],
        load: request.load ? request.spec.load : null,
      };
      const probeCapture = new Capture(() => kill(probe), serviceLimits.probeOutputBytes);
      const probeProcess = spawn(docker, ['run', '--rm', '-i', '--name', probe, ...hardening(network ?? `container:${service}`), probeImage],
        { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
      const probeErrors = new Capture(() => {}, 4096);
      probeProcess.stderr.on('data', chunk => probeErrors.push(chunk));
      probeProcess.stdout.on('data', chunk => probeCapture.push(chunk));
      probeProcess.stdin.on('error', () => {});
      probeProcess.stdin.end(JSON.stringify(plan));
      // If the service dies (for example a compile error), stop waiting for it to listen.
      void serviceDone.then(() => kill(probe));
      await new Promise<void>(resolve => { probeProcess.on('close', () => resolve()); probeProcess.on('error', () => resolve()); });
      probeOutput = probeCapture.text();
      if (!probeOutput) systemProblem = probeErrors.text().trim();
    } else if (!serviceExited) {
      systemProblem = `The sandbox did not start within ${serviceLimits.startSeconds} seconds. The runner may be busy; try again.`;
    }

    kill(service);
    await serviceDone;
    clearTimeout(wall);

    const pattern = new RegExp(`\\n?${mark} stage=(\\w+) exit=(\\d+)(?: ms=(\\d+))? oom=(\\d*)\\n?`);
    const marker = stderr.tail.match(pattern);
    const submission = request.hidden.length > 0;
    const logs = { stdout: submission ? '' : stdout.text(), stderr: submission ? '' : stderr.text().replace(pattern, ''), truncated: stdout.overflow || stderr.overflow };
    if (outputExceeded) return {
      ...fail('The service exceeded its output limit.'), stdout: logs.stdout, truncated: true,
    };
    if (marker?.[1] === 'compile') return { ...logs, verdict: 'compile_error', exitCode: null, durationMs: null, report: null };

    if (!probeOutput && marker?.[1] === 'run') {
      return { ...logs, verdict: 'runtime_error', exitCode: null, durationMs: null, report: null,
        stderr: `${logs.stderr}${logs.stderr ? '\n' : ''}Your service exited (code ${marker[2]}) before it listened on port ${request.spec.port}.` };
    }

    let report: ServiceReport | null = null;
    try { report = probeOutput ? JSON.parse(probeOutput) : null; } catch { report = null; }
    if (!report && submission) return fail('The submission could not be graded.');
    if (!report) return { ...logs, verdict: 'system_error', exitCode: null, durationMs: null, report: null,
      stderr: [logs.stderr, systemProblem ? `Runner: ${systemProblem}` : 'The service stopped before it could be tested.'].filter(Boolean).join('\n') };

    if (!report.listening) {
      const reason = marker?.[1] === 'run'
        ? `Your service exited (code ${marker[2]}) before it listened on port ${request.spec.port}.`
        : `Your service did not listen on port ${request.spec.port} within ${serviceLimits.startSeconds} seconds.`;
      return { ...logs, verdict: 'runtime_error', exitCode: null, durationMs: null, report: { ...report, results: [] }, stderr: `${logs.stderr}${logs.stderr ? '\n' : ''}${reason}` };
    }

    const { p95Ms, maxErrorRate } = request.spec.targets;
    const load = report.load && {
      ...report.load,
      targetP95Ms: p95Ms,
      maxErrorRate,
      passed: !report.load.problem && report.load.p95Ms <= p95Ms && report.load.errors / Math.max(1, report.load.requests) <= maxErrorRate,
    };
    const results = report.results.map(redact);
    const verdict: ServiceVerdict = results.some(result => !result.ok) ? 'wrong_answer' : load && !load.passed ? 'target_missed' : 'ok';
    return { ...logs, verdict, exitCode: null, durationMs: report.startupMs, report: { ...report, results, load: load || undefined } };
  } finally {
    if (network) {
      // Release endpoints before removing the bridge. The commands are bounded.
      dockerCommand(['rm', '-f', probe, service]);
      dockerCommand(['network', 'rm', network]);
    } else {
      kill(probe);
      kill(service);
    }
  }
}

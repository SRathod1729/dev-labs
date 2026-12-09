import { spawn, spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { LanguageId } from '@dev-labs/shared/labs';
import { runtimes } from './languages.ts';

// Every limit for untrusted code lives here.
export const limits = {
  compileSeconds: 20,
  runSeconds: 5,
  /** Hard stop for the whole container, including start-up and compiling. */
  wallSeconds: 45,
  memory: '512m',
  cpus: '1',
  pids: 128,
  /** Per stream; more than this stops the run. */
  outputBytes: 64 * 1024,
  workMb: 192,
  tmpMb: 32,
  fileBytes: 16 * 1024 * 1024,
};

export type Verdict = 'ok' | 'runtime_error' | 'compile_error' | 'timeout' | 'memory_limit' | 'output_limit' | 'system_error';

export type RunResult = {
  verdict: Verdict;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number | null;
  truncated: boolean;
};

export type RunRequest = {
  id?: string;
  language: LanguageId;
  /** File name to source. Names are checked again here even though the API checked them. */
  files: Record<string, string>;
  entry: string;
  stdin: string;
};

const safeName = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/;
// Terminals opened before Docker Desktop was installed do not have it on PATH, so on
// Windows fall back to Docker Desktop's install folder. DOCKER_BIN overrides both.
const desktopBin = 'C:\\Program Files\\Docker\\Docker\\resources\\bin';
const docker = process.env.DOCKER_BIN
  || (process.platform === 'win32' && existsSync(path.join(desktopBin, 'docker.exe')) ? path.join(desktopBin, 'docker.exe') : 'docker');
if (path.isAbsolute(docker)) {
  // Docker's helper programs (credentials, compose) sit next to the CLI.
  process.env.PATH = `${path.dirname(docker)}${path.delimiter}${process.env.PATH ?? ''}`;
}

/** Whether the Docker engine answers, and its version, for the start-up check. */
export function dockerStatus() {
  const result = spawnSync(docker, ['version', '--format', '{{.Server.Version}}'], { encoding: 'utf8', windowsHide: true, timeout: 15_000 });
  return result.status === 0 ? { ok: true as const, version: result.stdout.trim() }
    : { ok: false as const, reason: result.error ? `"${docker}" was not found` : (result.stderr || 'the engine did not answer').trim().split('\n')[0] };
}

// Runs inside the container as PID 1. It decodes submitted files into the writable
// tmpfs, compiles, runs with a time limit, and reports the outcome on stderr behind a
// random marker. The marker is unset before learner code starts; a learner who still
// finds it can only misreport their own run.
const script = `
M="$DL_MARK"; unset DL_MARK
oom() { sed -n 's/^oom_kill //p' /sys/fs/cgroup/memory.events 2>/dev/null || echo 0; }
report() { printf '\\n%s %s oom=%s\\n' "$M" "$1" "$(oom)" >&2; }
cd /work || { report "stage=setup exit=1"; exit 0; }
# The host writes trusted file names and base64 data, followed by a blank separator.
while IFS=' ' read -r filename data; do
  [ -n "$filename" ] || break
  printf '%s' "$data" | base64 -d > "$filename" || { report "stage=setup exit=1"; exit 0; }
done
base64 -d > /work/.dl-stdin || { report "stage=setup exit=1"; exit 0; }
if [ -n "$DL_COMPILE" ]; then
  timeout -s KILL "$DL_COMPILE_SECONDS" sh -c "$DL_COMPILE" </dev/null >/work/.dl-compile 2>&1
  c=$?
  if [ "$c" -ne 0 ]; then head -c 65536 /work/.dl-compile >&2; report "stage=compile exit=$c"; exit 0; fi
fi
s=$(date +%s%N)
timeout -s KILL "$DL_RUN_SECONDS" sh -c "$DL_RUN" </work/.dl-stdin
r=$?
e=$(date +%s%N)
report "stage=run exit=$r ms=$(( (e - s) / 1000000 ))"
`;

export function hasGVisor() {
  const result = spawnSync(docker, ['info', '--format', '{{if index .Runtimes "runsc"}}yes{{end}}'], {
    encoding: 'utf8', windowsHide: true, timeout: 15_000,
  });
  return result.status === 0 && result.stdout.trim() === 'yes';
}

/**
 * Hardening shared by every container the runner starts. Each flag closes off one way for
 * code to escape or overload the host. `network` is "none", or "container:<name>" for the
 * probe, which joins a service's loopback-only network.
 */
export function hardening(network: string) {
  const runtime = process.env.RUNNER_DOCKER_RUNTIME; // e.g. "runsc" for gVisor in production
  return [
    '--label', 'dev-labs.run=1',
    '--log-driver', 'none',
    ...(runtime ? ['--runtime', runtime] : []),
    '--network', network, // no internet: no downloads, attacks, or data leaving
    '--read-only', // system files cannot change
    '--tmpfs', `/work:rw,exec,nosuid,nodev,size=${limits.workMb}m,mode=1777`, // the only writable space
    '--tmpfs', `/tmp:rw,exec,nosuid,nodev,size=${limits.tmpMb}m,mode=1777`,
    '--memory', limits.memory, '--memory-swap', limits.memory, // no swap beyond the memory limit
    '--cpus', limits.cpus,
    '--pids-limit', String(limits.pids), // stops fork bombs
    '--user', '65534:65534', // nobody, never root
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges',
    '--ulimit', 'nofile=256:256',
    '--ulimit', `fsize=${limits.fileBytes}:${limits.fileBytes}`,
    '--ulimit', 'core=0',
  ];
}

const envArgs = (env: Record<string, string>) => Object.entries(env).flatMap(([key, value]) => ['-e', `${key}=${value}`]);

/** `docker run` arguments for learner code. Source is sent via stdin, with no bind mounts. */
export function dockerArgs(name: string, image: string, env: Record<string, string>, network = 'none') {
  return [
    'run', '--rm', '-i', '--name', name, ...hardening(network),
    '--workdir', '/work',
    ...envArgs(env),
    image, 'sh', '-c', script,
  ];
}

/** Collects a stream up to the output limit and reports when the limit is crossed. */
class Capture {
  private chunks: Buffer[] = [];
  private size = 0;
  tail = '';
  overflow = false;
  private readonly onOverflow: () => void;
  private readonly maxBytes: number;
  constructor(onOverflow: () => void, maxBytes = limits.outputBytes) {
    this.onOverflow = onOverflow;
    this.maxBytes = maxBytes;
  }
  push(chunk: Buffer) {
    this.tail = (this.tail + chunk.toString('utf8')).slice(-2048);
    if (this.overflow) return;
    const room = this.maxBytes - this.size;
    this.chunks.push(chunk.subarray(0, Math.max(0, room)));
    this.size += Math.min(chunk.length, room);
    if (chunk.length > room) {
      this.overflow = true;
      this.onOverflow();
    }
  }
  text() {
    return Buffer.concat(this.chunks).toString('utf8');
  }
}

function kill(name: string) {
  spawn(docker, ['rm', '-f', name], { stdio: 'ignore' }).on('error', () => {});
}

/** Frame source and program input for the container bootstrap. File names are allowlisted. */
export function encodeRunInput(files: Record<string, string>, stdin = '') {
  const lines = Object.entries(files).map(([name, source]) => `${name} ${Buffer.from(source).toString('base64')}`);
  return `${lines.join('\n')}\n\n${Buffer.from(stdin).toString('base64')}`;
}

/** Container environment for a run. Only these values reach learner code; never host variables. */
export function runEnv(language: LanguageId, entry: string, mark: string, runSeconds: number, extra: Record<string, string> = {}) {
  const runtime = runtimes[language];
  return {
    HOME: '/work', TMPDIR: '/tmp', LANG: 'C.UTF-8',
    DL_MARK: mark, DL_ENTRY: entry,
    DL_COMPILE: runtime.compile ?? '', DL_RUN: runtime.run,
    DL_COMPILE_SECONDS: String(limits.compileSeconds), DL_RUN_SECONDS: String(runSeconds),
    ...runtime.env, ...extra,
  };
}

/** True when every file name is safe and the entry file is among them. */
export function acceptableFiles(files: Record<string, string>, entry: string) {
  const names = Object.keys(files);
  return names.length > 0 && names.every(name => safeName.test(name)) && names.includes(entry);
}

export { Capture, kill, docker };

/** Run learner code in a fresh, locked-down container and classify the outcome. */
export async function runInSandbox(request: RunRequest): Promise<RunResult> {
  const runtime = runtimes[request.language];
  if (!runtime || !acceptableFiles(request.files, request.entry)) {
    return { verdict: 'system_error', stdout: '', stderr: 'This run has files the runner does not accept.', exitCode: null, durationMs: null, truncated: false };
  }

  const name = `dev-labs-run-${request.id ?? randomUUID()}`;
  const mark = `__DEVLABS_${randomBytes(12).toString('hex')}__`;
  try {
    const env = runEnv(request.language, request.entry, mark, limits.runSeconds);

    let stopped: 'output' | 'wall' | null = null;
    const stop = (reason: 'output' | 'wall') => { stopped ??= reason; kill(name); };
    const stdout = new Capture(() => stop('output'));
    const stderr = new Capture(() => stop('output'));

    const code = await new Promise<number | null>(resolve => {
      const child = spawn(docker, dockerArgs(name, runtime.image, env), { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
      const wall = setTimeout(() => stop('wall'), limits.wallSeconds * 1000);
      child.stdout.on('data', chunk => stdout.push(chunk));
      child.stderr.on('data', chunk => stderr.push(chunk));
      child.stdin.on('error', () => {}); // the program may exit before reading all input
      child.stdin.end(encodeRunInput(request.files, request.stdin));
      child.on('error', () => { clearTimeout(wall); resolve(null); });
      child.on('close', exitCode => { clearTimeout(wall); resolve(exitCode); });
    });

    const pattern = new RegExp(`\\n?${mark} stage=(\\w+) exit=(\\d+)(?: ms=(\\d+))? oom=(\\d*)\\n?`);
    const report = stderr.tail.match(pattern);
    const errorText = stderr.text().replace(pattern, '');
    const result = { stdout: stdout.text(), stderr: errorText, truncated: stdout.overflow || stderr.overflow };

    if (stopped === 'output') return { ...result, verdict: 'output_limit', exitCode: null, durationMs: null };
    if (!report) {
      if (stopped === 'wall') return { ...result, verdict: 'timeout', exitCode: null, durationMs: null };
      const message = code === null ? 'Docker is not available to the runner.' : 'The sandbox stopped before the program finished.';
      return { ...result, stderr: result.stderr || message, verdict: 'system_error', exitCode: null, durationMs: null };
    }

    const [, stage, exitText, msText, oomText] = report;
    const exitCode = Number(exitText);
    const durationMs = msText ? Number(msText) : null;
    const outOfMemory = Number(oomText || 0) > 0;
    const verdict: Verdict =
      outOfMemory ? 'memory_limit'
      : stage === 'setup' ? 'system_error'
      : stage === 'compile' ? (exitCode === 137 ? 'timeout' : 'compile_error')
      : exitCode === 137 && (durationMs ?? 0) >= limits.runSeconds * 1000 - 100 ? 'timeout'
      : exitCode === 0 ? 'ok'
      : 'runtime_error';
    return { ...result, verdict, exitCode, durationMs };
  } finally {
    kill(name);
  }
}

/** Remove containers left behind if the runner stopped mid-run. */
export function removeOrphans() {
  return new Promise<void>(resolve => {
    const list = spawn(docker, ['ps', '-aq', '--filter', 'label=dev-labs.run=1'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let ids = '';
    list.stdout.on('data', chunk => { ids += chunk; });
    list.on('error', () => resolve());
    list.on('close', () => {
      const found = ids.split(/\s+/).filter(Boolean);
      if (!found.length) return resolve();
      spawn(docker, ['rm', '-f', ...found], { stdio: 'ignore' }).on('close', () => resolve()).on('error', () => resolve());
    });
  });
}

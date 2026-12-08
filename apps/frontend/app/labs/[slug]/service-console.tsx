'use client';

import type { ServiceSpec } from '@dev-labs/shared/labs';
import { useEffect, useState } from 'react';
import { Lozenge, Tabs } from '../../../components';
import { ConsoleToggle, verdicts, type RunResult, type RunState } from './run-console';

const steps = {
  run: ['Start your service', 'Send the sample requests', 'Remove the containers'],
  submit: ['Start your service', 'Send the sample and hidden requests', 'Load test', 'Remove the containers'],
};

function Progress({ state }: { state: RunState }) {
  const mode = state.phase === 'sending' ? state.mode : state.phase === 'waiting' ? state.run.mode : 'run';
  const queued = state.phase === 'waiting' && state.run.status === 'queued';
  return <>
    <div className="run-status"><Lozenge appearance="inprogress">{queued ? 'Queued' : mode === 'submit' ? 'Submitting' : 'Running'}</Lozenge></div>
    <ol className="service-steps">{steps[mode === 'submit' ? 'submit' : 'run'].map(step => <li key={step}>{step}</li>)}</ol>
    {mode === 'submit' && <p className="run-hint">A submit includes a load test, so it takes up to a minute.</p>}
  </>;
}

function Summary({ run }: { run: RunResult }) {
  const results = run.report?.results ?? [];
  const passed = results.filter(result => result.ok).length;
  const verdict = run.verdict === 'ok'
    ? { label: run.mode === 'submit' ? 'Accepted' : 'Sample requests passed', appearance: 'success' as const }
    : verdicts[run.verdict!];
  return <div className="run-status">
    <Lozenge appearance={verdict.appearance}>{verdict.label}</Lozenge>
    {results.length > 0 && <span>{passed} of {results.length} requests passed</span>}
    {run.report?.listening && <span>Listening after {run.report.startupMs} ms</span>}
  </div>;
}

function Requests({ run }: { run: RunResult }) {
  const results = run.report?.results ?? [];
  if (!results.length) return <>
    <Summary run={run} />
    {run.stderr ? <pre className="run-stderr">{run.stderr}</pre> : <p className="run-hint">No requests were sent.</p>}
  </>;
  return <>
    <Summary run={run} />
    <table className="service-results">
      <thead><tr><th scope="col">Request</th><th scope="col">Response</th><th scope="col"><span className="sr-only">Result</span></th></tr></thead>
      <tbody>{results.map((result, index) => <tr key={index} className={result.ok ? undefined : 'failed'}>
        <td>
          <span className="service-name">{result.name}{result.hidden && <span className="service-hidden">hidden</span>}</span>
          {!result.hidden && <code><b>{result.method}</b> {result.path}</code>}
        </td>
        <td>
          {result.status > 0 && <code>{result.status}{result.location ? ` → ${result.location}` : ''}{result.latencyMs ? ` · ${result.latencyMs} ms` : ''}</code>}
          {result.problem && <span className="service-problem">{result.problem}</span>}
          {!result.hidden && !result.ok && result.body && <code className="service-body">{result.body}</code>}
        </td>
        <td className={result.ok ? 'service-ok' : 'service-fail'} aria-label={result.ok ? 'Passed' : 'Failed'}>{result.ok ? '✓' : '✕'}</td>
      </tr>)}</tbody>
    </table>
  </>;
}

function Load({ run, spec }: { run: RunResult | null; spec: ServiceSpec }) {
  const load = run?.report?.load;
  if (!load) return <p className="run-hint">
    Submit runs a load test: {spec.load.rps} requests a second for {spec.load.seconds} seconds
    ({spec.load.mix.map(kind => `${kind.method} ${kind.path}`).join(', ')}).
    The target is p95 under {spec.targets.p95Ms} ms with under {spec.targets.maxErrorRate * 100}% errors.
  </p>;
  if (load.problem) return <p className="run-error">{load.problem}</p>;
  const errorRate = load.errors / Math.max(1, load.requests);
  return <>
    <div className="run-status">
      <Lozenge appearance={load.passed ? 'success' : 'moved'}>{load.passed ? 'Targets met' : 'Targets missed'}</Lozenge>
      <span>{load.requests.toLocaleString()} requests in {spec.load.seconds} s</span>
    </div>
    <dl className="load-cards">
      <div><dt>p95 latency</dt><dd className={load.p95Ms <= load.targetP95Ms ? 'met' : 'missed'}>{load.p95Ms} ms</dd><small>target under {load.targetP95Ms} ms</small></div>
      <div><dt>p50 / p99</dt><dd>{load.p50Ms} / {load.p99Ms} ms</dd><small>median and tail</small></div>
      <div><dt>Throughput</dt><dd>{load.achievedRps}</dd><small>requests a second</small></div>
      <div><dt>Errors</dt><dd className={errorRate <= load.maxErrorRate ? 'met' : 'missed'}>{(errorRate * 100).toFixed(1)}%</dd><small>target under {load.maxErrorRate * 100}%</small></div>
    </dl>
  </>;
}

/** Console for service labs: request results, the load test, and the service's own output. */
export function ServiceConsole({ id, state, spec, collapsed, onToggle }: { id: string; state: RunState; spec: ServiceSpec; collapsed: boolean; onToggle: () => void }) {
  const [tab, setTab] = useState(0);
  const run = state.phase === 'done' ? state.run : null;
  // A finished submit opens on the load test; everything else on the requests.
  useEffect(() => { if (run) setTab(run.mode === 'submit' && run.report?.load ? 1 : 0); }, [run]);

  const busy = state.phase === 'sending' || state.phase === 'waiting';
  // Choosing a tab while the console is collapsed opens it.
  const choose = (index: number) => { setTab(index); if (collapsed) onToggle(); };
  return <section className={collapsed ? 'run-console collapsed' : 'run-console'} id={id} aria-label="Console">
    <ConsoleToggle panel="service-console-panel" collapsed={collapsed} onToggle={onToggle} />
    <Tabs id="service-console" tabs={['Requests', 'Load test', 'Service log']} selected={tab} onChange={choose}>
      <div className="run-output" aria-live="polite">
        {busy ? <Progress state={state} />
          : state.phase === 'error' ? <p className="run-error">{state.message}</p>
          : tab === 0 ? (run ? <Requests run={run} /> : <p className="run-hint">Run starts your service and sends the sample requests. Submit adds hidden tests and a load test.</p>)
          : tab === 1 ? <Load run={run} spec={spec} />
          : run && (run.stdout || run.stderr) ? <>
            {run.stdout && <pre className="run-stdout">{run.stdout}</pre>}
            {run.stderr && <pre className="run-stderr">{run.stderr}</pre>}
            {run.truncated && <p className="run-hint">The log was cut off at 64 KB.</p>}
          </> : <p className="run-hint">Anything your service prints appears here.</p>}
      </div>
    </Tabs>
  </section>;
}

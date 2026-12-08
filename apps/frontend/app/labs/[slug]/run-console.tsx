'use client';

import type { LanguageId } from '@dev-labs/shared/labs';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Lozenge, Tabs, type LozengeAppearance } from '../../../components';

export type RequestResult = {
  name: string; method: string; path: string; hidden: boolean; status: number;
  location?: string; body?: string; latencyMs: number; ok: boolean; problem?: string;
};

export type ServiceReport = {
  listening: boolean;
  startupMs: number;
  results: RequestResult[];
  load?: { requests: number; errors: number; p50Ms: number; p95Ms: number; p99Ms: number; achievedRps: number;
    targetP95Ms: number; maxErrorRate: number; passed: boolean; problem?: string };
};

export type RunMode = 'program' | 'run' | 'submit';

export type RunResult = {
  id: string;
  mode: RunMode;
  status: 'queued' | 'running' | 'finished';
  verdict: 'ok' | 'runtime_error' | 'compile_error' | 'timeout' | 'memory_limit' | 'output_limit' | 'wrong_answer' | 'target_missed' | 'system_error' | null;
  stdout: string | null;
  stderr: string | null;
  exitCode: number | null;
  durationMs: number | null;
  truncated: boolean;
  report: ServiceReport | null;
};

export type RunState =
  | { phase: 'idle' }
  | { phase: 'sending'; mode: RunMode }
  | { phase: 'waiting'; run: RunResult }
  | { phase: 'done'; run: RunResult }
  | { phase: 'error'; message: string };

export const verdicts: Record<NonNullable<RunResult['verdict']>, { label: string; appearance: LozengeAppearance }> = {
  ok: { label: 'Finished', appearance: 'success' },
  runtime_error: { label: 'Runtime error', appearance: 'removed' },
  compile_error: { label: 'Compile error', appearance: 'removed' },
  timeout: { label: 'Time limit exceeded', appearance: 'moved' },
  memory_limit: { label: 'Memory limit exceeded', appearance: 'moved' },
  output_limit: { label: 'Output limit exceeded', appearance: 'moved' },
  wrong_answer: { label: 'Wrong answer', appearance: 'removed' },
  target_missed: { label: 'Targets missed', appearance: 'moved' },
  system_error: { label: 'Could not run', appearance: 'removed' },
};

async function json<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'The runner is unavailable. Try again.');
  return data;
}

/** Sends code to the runner and polls for the result. */
export function useCodeRun(lab: string) {
  const [state, setState] = useState<RunState>({ phase: 'idle' });
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const run = useCallback(async (language: LanguageId, files: Record<string, string>, stdin: string, mode: RunMode = 'program') => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setState({ phase: 'sending', mode });
    try {
      const { id } = await fetch(`/api/labs/${lab}/runs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(mode === 'program' ? { language, files, stdin } : { language, files, mode }),
        signal,
      }).then(json<{ id: string }>);

      // Service submits include a load test, so allow them longer.
      const deadline = Date.now() + (mode === 'submit' ? 240_000 : 90_000);
      while (!signal.aborted) {
        const result = await fetch(`/api/runs/${id}`, { cache: 'no-store', signal }).then(json<RunResult>);
        if (result.status === 'finished') {
          setState({ phase: 'done', run: result });
          return;
        }
        setState({ phase: 'waiting', run: result });
        if (Date.now() > deadline) throw new Error('The runner did not answer in time. Try again.');
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      if (!signal.aborted) setState({ phase: 'error', message: error instanceof Error ? error.message : 'The runner is unavailable. Try again.' });
    }
  }, [lab]);

  const busy = state.phase === 'sending' || state.phase === 'waiting';
  return { state, run, busy };
}

function Status({ state }: { state: RunState }) {
  if (state.phase === 'sending') return <Lozenge appearance="inprogress">Sending</Lozenge>;
  if (state.phase === 'waiting') return <Lozenge appearance="inprogress">{state.run.status === 'queued' ? 'Queued' : 'Running'}</Lozenge>;
  if (state.phase !== 'done' || !state.run.verdict) return null;
  const { run } = state;
  const verdict = verdicts[run.verdict!];
  return <>
    <Lozenge appearance={verdict.appearance}>{verdict.label}</Lozenge>
    {run.durationMs !== null && <span>{run.durationMs} ms</span>}
    {run.exitCode !== null && run.verdict !== 'ok' && run.verdict !== 'compile_error' && <span>Exit code {run.exitCode}</span>}
  </>;
}

/** Console under the editor: program output and the text sent to standard input. */
/** Collapses the console to its tab bar so the editor gets the full height. */
export function ConsoleToggle({ panel, collapsed, onToggle }: { panel: string; collapsed: boolean; onToggle: () => void }) {
  return <Button appearance="subtle" spacing="compact" className="console-toggle"
    aria-label={collapsed ? 'Show console' : 'Hide console'} title={collapsed ? 'Show console' : 'Hide console'}
    aria-expanded={!collapsed} aria-controls={panel} onClick={onToggle}
    iconBefore={collapsed ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />} />;
}

export function RunConsole({ id, state, stdin, onStdin, collapsed, onToggle }: {
  id: string; state: RunState; stdin: string; onStdin: (value: string) => void; collapsed: boolean; onToggle: () => void;
}) {
  const [tab, setTab] = useState(0);
  // Show the output as soon as a run starts.
  useEffect(() => { if (state.phase === 'sending') setTab(0); }, [state.phase]);
  const run = state.phase === 'done' ? state.run : null;

  // Choosing a tab while the console is collapsed opens it.
  const choose = (index: number) => { setTab(index); if (collapsed) onToggle(); };
  return <section className={collapsed ? 'run-console collapsed' : 'run-console'} id={id} aria-label="Console">
    <ConsoleToggle panel="run-console-panel" collapsed={collapsed} onToggle={onToggle} />
    <Tabs id="run-console" tabs={['Output', 'Input']} selected={tab} onChange={choose}>
      {tab === 0 ? <div className="run-output" aria-live="polite">
        <div className="run-status"><Status state={state} /></div>
        {state.phase === 'idle' && <p className="run-hint">Run your code to see its output here. Press Ctrl+Enter in the editor to run.</p>}
        {state.phase === 'error' && <p className="run-error">{state.message}</p>}
        {run && <>
          {run.stdout ? <pre className="run-stdout">{run.stdout}</pre> : !run.stderr && <p className="run-hint">The program printed nothing.</p>}
          {run.stderr && <pre className="run-stderr">{run.stderr}</pre>}
          {run.truncated && <p className="run-hint">Output was cut off at 64 KB.</p>}
        </>}
      </div> : <div className="run-input">
        <label htmlFor="run-stdin" className="sr-only">Standard input</label>
        <textarea id="run-stdin" value={stdin} spellCheck={false} maxLength={64 * 1024}
          placeholder="Text your program reads from standard input" onChange={event => onStdin(event.currentTarget.value)} />
      </div>}
    </Tabs>
  </section>;
}

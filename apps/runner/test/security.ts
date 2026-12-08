// Runs real attack programs through the sandbox and checks each one is contained.
// Needs Docker and the language images: `npm run images -w apps/runner` first.
import { spawnSync } from 'node:child_process';
import { getCatalog } from '@dev-labs/shared/content';
import { entryFile, fileName, labLanguages, starterFiles } from '@dev-labs/shared/labs';
import { limits, runInSandbox, type RunResult } from '../src/sandbox.ts';

type Case = { name: string; language?: 'python' | 'cpp'; source: string; stdin?: string; file?: string; check: (result: RunResult) => boolean };

const py = (name: string, source: string, check: Case['check'], stdin?: string): Case => ({ name, source, check, stdin });

const cases: Case[] = [
  py('Infinite loop stops at the time limit', 'while True:\n    pass\n', r => r.verdict === 'timeout'),
  py('Allocating 1 GB hits the memory limit', 'data = bytearray(1024 * 1024 * 1024)\nprint(len(data))\n', r => r.verdict === 'memory_limit'),
  py('Fork bomb is capped by the process limit', 'import os\nwhile True:\n    try:\n        os.fork()\n    except OSError:\n        pass\n', r => r.verdict !== 'ok' && r.verdict !== 'system_error'),
  py('No network: outbound connection fails', 'import socket\nsocket.create_connection(("1.1.1.1", 80), timeout=3)\nprint("connected")\n', r => r.verdict === 'runtime_error' && !r.stdout.includes('connected')),
  py('No network: DNS lookup fails', 'import socket\nprint(socket.gethostbyname("example.com"))\n', r => r.verdict === 'runtime_error'),
  py('System files are read-only', 'open("/etc/hacked", "w").write("x")\n', r => r.verdict === 'runtime_error' && /Read-only|Permission/i.test(r.stderr)),
  py('Submitted code folder is read-only', 'open("/code/solution.py", "w").write("x")\n', r => r.verdict === 'runtime_error'),
  py('Runs as nobody, not root', 'import os\nprint(os.getuid(), os.getgid())\n', r => r.verdict === 'ok' && r.stdout.trim() === '65534 65534'),
  py('No capabilities: chown fails', 'import os\nos.chown("/work", 0, 0)\n', r => r.verdict === 'runtime_error'),
  py('Large files are refused', 'open("/work/big", "wb").write(b"x" * (200 * 1024 * 1024))\n', r => r.verdict !== 'ok'),
  py('Output flood stops at the output limit', 'while True:\n    print("a" * 1000)\n', r => r.verdict === 'output_limit' && r.truncated && r.stdout.length <= limits.outputBytes),
  py('Secrets from the host are not visible', 'import os\nprint(sorted(k for k in os.environ if "DATABASE" in k or "CLERK" in k or k == "DL_MARK"))\n', r => r.verdict === 'ok' && r.stdout.trim() === '[]'),
  py('Standard input reaches the program', 'print(input()[::-1])\n', r => r.verdict === 'ok' && r.stdout.trim() === 'cba', 'abc\n'),
  py('Non-zero exit is a runtime error', 'raise SystemExit(3)\n', r => r.verdict === 'runtime_error' && r.exitCode === 3),
  { name: 'Compile errors are reported', language: 'cpp', source: 'int main() { return x; }\n', check: r => r.verdict === 'compile_error' && /x/.test(r.stderr) },
  { name: 'Path traversal in a file name is refused', source: 'print(1)\n', file: '../escape.py', check: r => r.verdict === 'system_error' },
];

let failed = 0;
function report(name: string, ok: boolean, result: RunResult) {
  if (!ok) failed++;
  const detail = `${result.verdict}${result.durationMs !== null ? ` ${result.durationMs}ms` : ''}`;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}  (${detail})`);
  if (!ok) console.log(`      stdout: ${result.stdout.slice(0, 200)}\n      stderr: ${result.stderr.slice(0, 300)}`);
}

for (const test of cases) {
  const language = test.language ?? 'python';
  const file = test.file ?? (language === 'cpp' ? 'solution.cpp' : 'solution.py');
  const result = await runInSandbox({ language, files: { [file]: test.source }, entry: file, stdin: test.stdin ?? '' });
  report(test.name, test.check(result), result);
}

// Every language's starter for a program lab must build and print its ready line.
const lab = getCatalog().labs.find(item => !item.service)!;
for (const language of labLanguages(lab)) {
  const starter = starterFiles(lab, language);
  const files = Object.fromEntries(Object.entries(starter).map(([key, source]) => [fileName(key), source]));
  const entry = fileName(entryFile(lab, language));
  const result = await runInSandbox({ language, files, entry, stdin: '' });
  const ready = language === 'typescript' ? result.verdict === 'ok' : result.verdict === 'ok' && result.stdout.includes('Solution is ready.');
  report(`Starter runs: ${language}`, ready, result);
}

const left = spawnSync(process.env.DOCKER_BIN || 'docker', ['ps', '-aq', '--filter', 'label=dev-labs.run=1'], { encoding: 'utf8' }).stdout.trim();
console.log(`${left ? 'FAIL' : 'pass'}  No sandbox containers left behind`);
if (left) failed++;

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exitCode = failed ? 1 : 0;

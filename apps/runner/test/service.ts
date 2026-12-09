// Checks service labs end to end in Docker: every lab's generated starters start, correct
// solutions are accepted under load, and broken or hostile services are contained.
// Needs Docker and the images: `npm run images -w apps/runner`.
import { spawnSync } from 'node:child_process';
import { getCatalog } from '@dev-labs/shared/content';
import { entryFile, fileName, labLanguages, starterFiles, type Lab, type LanguageId } from '@dev-labs/shared/labs';
import { runService, type ServiceRunResult } from '../src/service.ts';

const catalog = getCatalog();
const serviceLabs = catalog.labs.filter(lab => lab.service);
let failed = 0;

function report(name: string, ok: boolean, result: ServiceRunResult) {
  if (!ok) failed++;
  const results = result.report?.results ?? [];
  const passed = results.filter(r => r.ok).length;
  const load = result.report?.load;
  const detail = [result.verdict, results.length ? `${passed}/${results.length} requests` : '', load ? `load p95 ${load.p95Ms} ms, ${load.errors} errors, ${load.achievedRps} req/s` : '']
    .filter(Boolean).join(' · ');
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}  (${detail})`);
  if (!ok) console.log(`      stderr: ${result.stderr.slice(0, 400)}\n      problems: ${results.filter(r => !r.ok).map(r => `${r.name}: ${r.problem}`).slice(0, 3).join(' | ')}${load?.problem ? `\n      load: ${load.problem}` : ''}`);
}

/** The starter for a language with `edit` applied, as file name -> source. */
function starter(lab: Lab, language: LanguageId, edit: (source: string) => string = source => source) {
  return Object.fromEntries(Object.entries(starterFiles(lab, language)).map(([key, source]) => [fileName(key), edit(source)]));
}

const runLab = (lab: Lab, language: LanguageId, files: Record<string, string>, submit = false) => runService({
  language, files, entry: fileName(entryFile(lab, language)), spec: lab.service!,
  hidden: submit && lab.slug === 'url-shortener'
    ? [{ name: 'An expired link returns 410', method: 'GET', path: '/{c1}', time: 31536001, expect: { status: [410] } }]
    : [],
  load: submit,
});

function replaceOnce(source: string, find: string, replace: string) {
  if (!source.includes(find)) throw new Error(`Template text not found: ${find.slice(0, 60)}`);
  return source.replace(find, replace);
}

// 1. Every service lab's generated starter compiles, listens, and answers 501 in every language.
for (const lab of serviceLabs) {
  for (const language of labLanguages(lab)) {
    const result = await runLab(lab, language, starter(lab, language));
    const notImplemented = Boolean(result.report?.listening) && result.report!.results.every(r => [0, 404, 501].includes(r.status));
    report(`${lab.slug}: starter starts and answers 501 (${language})`, result.verdict === 'wrong_answer' && notImplemented, result);
  }
}

// 2. URL shortener: a correct solution written from scratch is accepted.
const urlShortener = catalog.findLab('url-shortener')!;
const shortener = `import json, os, secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

YEAR = 31_536_000
links = {}

class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def reply(self, status, body=b"", headers=()):
        self.send_response(status)
        for key, value in headers: self.send_header(key, value)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def now(self): return int(self.headers.get("X-Test-Time", "0"))
    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        try: url = json.loads(raw).get("url", "")
        except Exception: url = ""
        parts = urlparse(url) if isinstance(url, str) else None
        if self.path != "/links" or not parts or parts.scheme not in ("http", "https") or not parts.netloc:
            return self.reply(400, b'{"error":"bad url"}')
        code = secrets.token_urlsafe(5)
        links[code] = (url, self.now())
        self.reply(201, json.dumps({"code": code}).encode(), [("Content-Type", "application/json")])
    def do_GET(self):
        link = links.get(self.path[1:])
        if not link: return self.reply(404)
        if self.now() - link[1] > YEAR: return self.reply(410)
        self.reply(302, headers=[("Location", link[0])])
    def log_message(self, *args): pass

print("listening", flush=True)
ThreadingHTTPServer(("0.0.0.0", int(os.environ["PORT"])), Handler).serve_forever()
`;
const accepted = await runLab(urlShortener, 'python', { 'app.py': shortener }, true);
report('url-shortener: correct solution is accepted under load', accepted.verdict === 'ok' && accepted.report?.load?.passed === true, accepted);
report('url-shortener: hidden tests reveal only their names', !accepted.stdout && !accepted.stderr && accepted.report!.results.some(r => r.hidden && !r.path && !r.body && !r.location && r.status === 0 && r.latencyMs === 0), accepted);
const wrong = await runLab(urlShortener, 'python', { 'app.py': shortener.replace('> YEAR', '> YEAR * 2') }, true);
report('url-shortener: a missed expiry check is a wrong answer', wrong.verdict === 'wrong_answer' && wrong.report!.results.some(r => r.name.startsWith('An expired link') && !r.ok), wrong);

// 3. Rate limiter: the solution is written into the generated templates, proving their router works.
const rateLimiter = catalog.findLab('rate-limiter')!;
const solutions: Partial<Record<LanguageId, (source: string) => string>> = {
  python: source => replaceOnce(replaceOnce(source,
    '# Keep your service\'s state here, for example a dict.', 'COUNTS = {}'),
    '    # TODO: implement this route.\n    return 501, {"error": "not implemented"}, {}',
    `    client = req.headers.get("X-Client-Id")
    if not client:
        return 400, {"error": "missing X-Client-Id"}, {}
    key = (client, req.now)
    used = COUNTS.get(key, 0)
    if used >= 5:
        return 429, {"error": "too many requests"}, {"Retry-After": "1"}
    COUNTS[key] = used + 1
    return 200, {"remaining": 4 - used}, {}`),
  go: source => replaceOnce(replaceOnce(replaceOnce(source,
    '\t"strings"\n', '\t"strings"\n\t"sync"\n'),
    '// Keep your service\'s state here. Guard it with a sync.Mutex: handlers run concurrently.', 'var (\n\tmu     sync.Mutex\n\tcounts = map[string]int{}\n)'),
    '\t// TODO: implement this route.\n\treturn Response{Status: 501, Body: map[string]string{"error": "not implemented"}}',
    `\tclient := req.Header.Get("X-Client-Id")
\tif client == "" {
\t\treturn Response{Status: 400, Body: map[string]string{"error": "missing X-Client-Id"}}
\t}
\tkey := client + "@" + strconv.FormatInt(req.Now, 10)
\tmu.Lock()
\tused := counts[key]
\tif used < 5 {
\t\tcounts[key] = used + 1
\t}
\tmu.Unlock()
\tif used >= 5 {
\t\treturn Response{Status: 429, Body: map[string]string{"error": "too many requests"}, Headers: map[string]string{"Retry-After": "1"}}
\t}
\treturn Response{Status: 200, Body: map[string]int{"remaining": 4 - used}}`),
  typescript: source => replaceOnce(replaceOnce(source,
    '// Keep your service\'s state here, for example a Map.', 'const counts = new Map<string, number>();'),
    "  // TODO: implement this route.\n  return { status: 501, body: { error: 'not implemented' } };",
    `  const client = req.headers['x-client-id'];
  if (typeof client !== 'string' || !client) return { status: 400, body: { error: 'missing X-Client-Id' } };
  const key = \`\${client}@\${req.now}\`;
  const used = counts.get(key) ?? 0;
  if (used >= 5) return { status: 429, body: { error: 'too many requests' }, headers: { 'Retry-After': '1' } };
  counts.set(key, used + 1);
  return { status: 200, body: { remaining: 4 - used } };`),
};
for (const [language, solve] of Object.entries(solutions) as [LanguageId, (source: string) => string][]) {
  const result = await runLab(rateLimiter, language, starter(rateLimiter, language, solve), true);
  report(`rate-limiter: template solution is accepted (${language})`, result.verdict === 'ok' && result.report?.load?.passed === true, result);
}
const noRetry = await runLab(rateLimiter, 'python', starter(rateLimiter, 'python', source => solutions.python!(source).replace('{"Retry-After": "1"}', '{}')), true);
report('rate-limiter: a missing Retry-After header is a wrong answer', noRetry.verdict === 'wrong_answer'
  && noRetry.report!.results.some(r => !r.ok && /Retry-After/.test(r.problem ?? '')), noRetry);

// 4. Broken and hostile services are contained.
const python = (source: string) => ({ 'app.py': source });
const silent = await runLab(urlShortener, 'python', python('import time\ntime.sleep(600)\n'));
report('A service that never listens is reported', silent.verdict === 'runtime_error' && /did not listen/.test(silent.stderr), silent);
const crash = await runLab(urlShortener, 'python', python('raise SystemExit(4)\n'));
report('A service that exits at start is reported', crash.verdict === 'runtime_error' && /exited \(code 4\)/.test(crash.stderr), crash);
const compile = await runLab(urlShortener, 'go', { 'main.go': 'package main\nfunc main() { undefined() }\n' });
report('Compile errors are reported', compile.verdict === 'compile_error' && /undefined/.test(compile.stderr), compile);
const outbound = await runLab(urlShortener, 'python', python(`import socket, os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
try:
    socket.create_connection(("1.1.1.1", 80), timeout=3); print("INTERNET REACHABLE", flush=True)
except OSError as error:
    print("no internet:", error, flush=True)
class H(BaseHTTPRequestHandler):
    def do_GET(self): self.send_response(404); self.end_headers()
    def do_POST(self): self.send_response(404); self.end_headers()
ThreadingHTTPServer(("0.0.0.0", int(os.environ["PORT"])), H).serve_forever()
`));
report('A service cannot reach the internet', outbound.stdout.includes('no internet') && !outbound.stdout.includes('INTERNET REACHABLE'), outbound);

const left = spawnSync(process.env.DOCKER_BIN || 'docker', ['ps', '-aq', '--filter', 'label=dev-labs.run=1'], { encoding: 'utf8' }).stdout.trim();
console.log(`${left ? 'FAIL' : 'pass'}  No service or probe containers left behind`);
if (left) failed++;
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll service checks passed.');
process.exitCode = failed ? 1 : 0;

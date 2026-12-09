// Server-only: loads labs from content/ JSON files. Never import this from a client component;
// it reads the file system, and hidden tests must never reach the browser.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { Catalog, Lab, ServiceRequest, ServiceSpec } from './lab.ts';
import { languageIds, type LanguageId } from './languages.ts';

// ---- Schemas: every content file is checked when it loads, so a broken lab never ships. ----

const method = z.enum(['GET', 'POST', 'PUT', 'DELETE']);
const headers = z.record(z.string(), z.string());

const serviceRequest = z.strictObject({
  name: z.string().min(1),
  method,
  path: z.string().startsWith('/'),
  time: z.number().int().nonnegative().optional(),
  headers: headers.optional(),
  body: z.string().optional(),
  repeat: z.number().int().min(1).max(200).optional(),
  capture: z.record(z.string().regex(/^[A-Za-z0-9_]+$/), z.string()).optional(),
  expect: z.strictObject({
    status: z.array(z.number().int().min(100).max(599)).min(1),
    location: z.string().optional(),
    headers: headers.optional(),
    jsonFields: z.array(z.string()).optional(),
    json: z.record(z.string(), z.unknown()).optional(),
    jsonLength: z.record(z.string(), z.number().int().nonnegative()).optional(),
    distinct: z.tuple([z.string(), z.string()]).optional(),
  }),
});

const serviceSpec = z.strictObject({
  port: z.number().int().min(1024).max(65535),
  endpoints: z.array(z.strictObject({ method, path: z.string().startsWith('/'), description: z.string(), statuses: z.string() })).min(1),
  samples: z.array(serviceRequest),
  load: z.strictObject({
    setup: z.array(serviceRequest),
    rps: z.number().int().min(1).max(2000),
    seconds: z.number().int().min(1).max(60),
    mix: z.array(z.strictObject({
      weight: z.number().int().min(1),
      method,
      path: z.string().startsWith('/'),
      time: z.number().int().nonnegative().optional(),
      headers: headers.optional(),
      body: z.string().optional(),
      expectStatus: z.array(z.number().int().min(100).max(599)).min(1),
    })).min(1),
  }),
  targets: z.strictObject({ p95Ms: z.number().positive(), maxErrorRate: z.number().min(0).max(1) }),
});

const track = z.enum(['System design', 'Low-level design']);
const difficulty = z.enum(['Easy', 'Medium', 'Hard']);

const secureUrl = z.url().refine(url => url.startsWith('https://'), 'Use an HTTPS source URL.');

const labFile = z.strictObject({
  title: z.string().min(1),
  track,
  difficulty,
  topics: z.array(z.string()),
  intro: z.string(),
  steps: z.array(z.string().min(1)).min(1).optional(),
  example: z.string().min(1).optional(),
  interview: z.strictObject({
    reference: secureUrl,
    reports: z.array(z.strictObject({ company: z.string().min(1), url: secureUrl })).min(1),
  }).optional(),
  requirements: z.array(z.string()),
  scale: z.array(z.string()),
  questions: z.array(z.string()),
  review: z.array(z.string()).min(1),
  /** Program labs: the TypeScript starter files, by file name. */
  starter: z.record(z.string().regex(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/), z.string()).optional(),
  entryFile: z.string().optional(),
  service: serviceSpec.optional(),
}).refine(lab => Boolean(lab.starter) !== Boolean(lab.service), 'A lab needs exactly one of "starter" (program lab) or "service" (service lab).');

const catalogFile = z.strictObject({
  systemDesign: z.array(z.string()),
  lldModules: z.array(z.strictObject({ id: z.string(), title: z.string(), labs: z.array(z.string()) })),
  planned: z.array(z.strictObject({ title: z.string(), track, difficulty, topics: z.array(z.string()) })),
});

const starterManifest = z.strictObject({
  service: z.array(z.strictObject({ language: z.enum(languageIds), file: z.string(), comment: z.string(), template: z.string() })),
  program: z.array(z.strictObject({ language: z.enum(languageIds), file: z.string(), comment: z.string(), template: z.string() })),
});

const hiddenTestsFile = z.strictObject({ tests: z.array(serviceRequest) });

// ---- Reading files ----

/** The content folder: DEV_LABS_CONTENT, or the nearest content/catalog.json above the working directory. */
function contentRoot() {
  if (process.env.DEV_LABS_CONTENT) return path.resolve(process.env.DEV_LABS_CONTENT);
  for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, 'content', 'catalog.json'))) return path.join(dir, 'content');
    if (path.dirname(dir) === dir) throw new Error('Could not find content/catalog.json. Set DEV_LABS_CONTENT to the content folder.');
  }
}

function readJson<T>(root: string, file: string, schema: z.ZodType<T>): T {
  const full = path.join(root, file);
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(full, 'utf8'));
  } catch (error) {
    throw new Error(`content/${file}: ${error instanceof Error ? error.message : 'could not be read'}`);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(issue => `${issue.path.join('.') || '(file)'}: ${issue.message}`).join('; ');
    throw new Error(`content/${file} is invalid: ${problems}`);
  }
  return parsed.data;
}

// ---- Starters ----

const commentBlock = (lines: string[], comment: string) => lines.map(line => `${comment} ${line}`.trimEnd()).join('\n');

/** Unique routes in endpoint order, literal paths first so they win over parameters. */
function routes(spec: ServiceSpec) {
  const byKey = new Map<string, { method: string; path: string; summaries: string[]; statuses: string[] }>();
  for (const endpoint of spec.endpoints) {
    const key = `${endpoint.method} ${endpoint.path}`;
    const route = byKey.get(key) ?? { method: endpoint.method, path: endpoint.path, summaries: [], statuses: [] };
    route.summaries.push(endpoint.description);
    route.statuses.push(...endpoint.statuses.split(/,\s*/));
    byKey.set(key, route);
  }
  const params = (p: string) => (p.match(/\{/g) ?? []).length;
  return [...byKey.values()].sort((a, b) => params(a.path) - params(b.path));
}

function routeNames(method: string, route: string) {
  const words = [method.toLowerCase(), ...route.split('/').filter(Boolean)
    .flatMap(part => part.startsWith('{') ? ['by', part.slice(1, -1)] : [part])
    .flatMap(part => part.split(/[^A-Za-z0-9]+/).filter(Boolean))];
  if (words.length === 1) words.push('root');
  return {
    snake: words.map(word => word.toLowerCase()).join('_'),
    camel: words.map((word, i) => i ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word.toLowerCase()).join(''),
  };
}

/** Repeat each `@each-route` … `@end-each-route` block once per route, filling its placeholders. */
function renderService(template: string, spec: ServiceSpec, header: string) {
  const list = routes(spec);
  const rendered = template.replace(/^[^\n]*@each-route[^\n]*\n([\s\S]*?)^[^\n]*@end-each-route[^\n]*\n/gm, (_block, body: string) =>
    list.map((route, index) => {
      const names = routeNames(route.method, route.path);
      const values: Record<string, string> = {
        method: route.method, path: route.path, snake: names.snake, camel: names.camel,
        summary: route.summaries.join(' '), statuses: [...new Set(route.statuses)].join(', '),
        comma: index < list.length - 1 ? ',' : '',
      };
      return body.replace(/\{\{(\w+)\}\}/g, (match, name: string) => values[name] ?? match);
    }).join(''));
  return rendered.replace('{{header}}', header);
}

function buildStarters(root: string, slug: string, lab: z.infer<typeof labFile>, manifest: z.infer<typeof starterManifest>) {
  const starters: Lab['starters'] = {};
  const entryFiles: Lab['entryFiles'] = {};
  const template = (file: string) => readFileSync(path.join(root, 'starters', file), 'utf8');

  if (lab.service) {
    for (const item of manifest.service) {
      const header = commentBlock([
        `${lab.title}: build the HTTP service below.`, '',
        ...lab.service.endpoints.map(endpoint => `${endpoint.method} ${endpoint.path}  ${endpoint.description} (${endpoint.statuses})`), '',
        'Every request carries an X-Test-Time header (seconds). Treat it as the current time.',
      ], item.comment);
      const key = `${item.language}/${item.file}`;
      starters[item.language] = { [key]: renderService(template(item.template), lab.service, header) };
      entryFiles[item.language] = key;
    }
    return { starters, entryFiles };
  }

  // Program labs: TypeScript uses the lab's own files; other languages use a template.
  starters.typescript = { ...lab.starter };
  entryFiles.typescript = lab.entryFile && lab.starter?.[lab.entryFile] !== undefined ? lab.entryFile : Object.keys(lab.starter ?? {})[0];
  if (!entryFiles.typescript) throw new Error(`content/labs/${slug}/lab.json: "starter" needs at least one file.`);
  const brief = (comment: string) => commentBlock([lab.title, '', lab.intro, '', 'Requirements:', ...lab.requirements.map(item => `- ${item}`)], comment);
  for (const item of manifest.program) {
    const key = `${item.language}/${item.file}`;
    starters[item.language] = { [key]: template(item.template).replace('{{brief}}', brief(item.comment)) };
    entryFiles[item.language] = key;
  }
  // Keep the usual language order in the picker.
  const ordered: Lab['starters'] = {};
  for (const id of languageIds) if (starters[id]) ordered[id] = starters[id];
  return { starters: ordered, entryFiles };
}

// ---- Loading ----

let cached: Catalog | undefined;

/** All labs, loaded and checked once per process. Throws with the file and field on bad content. */
export function getCatalog(): Catalog {
  if (cached) return cached;
  const root = contentRoot();
  const catalog = readJson(root, 'catalog.json', catalogFile);
  const manifest = readJson(root, 'starters/manifest.json', starterManifest);

  const loadLab = (slug: string): Lab => {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`content/catalog.json: "${slug}" is not a valid lab slug.`);
    const lab = readJson(root, `labs/${slug}/lab.json`, labFile);
    const { starter: _starter, entryFile: _entry, ...rest } = lab;
    return { slug, ...rest, ...buildStarters(root, slug, lab, manifest) };
  };

  const systemLabs = catalog.systemDesign.map(loadLab);
  const lldModules = catalog.lldModules.map(module => ({ id: module.id, title: module.title, lessons: module.labs.map(loadLab) }));
  const lldLabs = lldModules.flatMap(module => module.lessons);
  const labs = [...systemLabs, ...lldLabs];
  const slugs = new Set<string>();
  for (const lab of labs) {
    if (slugs.has(lab.slug)) throw new Error(`content/catalog.json: lab "${lab.slug}" is listed twice.`);
    slugs.add(lab.slug);
  }
  const bySlug = new Map(labs.map(lab => [lab.slug, lab]));
  cached = { labs, systemLabs, lldModules, lldLabs, plannedLabs: catalog.planned, findLab: slug => bySlug.get(slug) };
  return cached;
}

/** Hidden tests for a service lab. Runner only: these must never be sent to a browser. */
export function getHiddenTests(slug: string): readonly ServiceRequest[] {
  const directory = process.env.DEV_LABS_PRIVATE_TESTS;
  if (!directory || !/^[a-z0-9-]+$/.test(slug)) return [];
  const root = path.resolve(directory);
  const file = `${slug}.json`;
  return existsSync(path.join(root, file)) ? readJson(root, file, hiddenTestsFile).tests : [];
}

export type { LanguageId };

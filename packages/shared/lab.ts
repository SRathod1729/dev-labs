import type { LanguageId } from './languages.ts';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/**
 * One HTTP request the test probe sends to a learner's service, and what it checks.
 * `{name}` in a path, header, or body is replaced with a value captured from an earlier response.
 */
export interface ServiceRequest {
  name: string;
  method: HttpMethod;
  path: string;
  /** Sent as the X-Test-Time header (seconds), so time-based rules can be tested without waiting. */
  time?: number;
  headers?: Record<string, string>;
  body?: string;
  /** Send the request this many times in a row; every response must meet `expect`. */
  repeat?: number;
  /** Save a string field of the JSON response under a name, e.g. { c1: 'code' }. */
  capture?: Record<string, string>;
  expect: {
    status: number[];
    /** Exact Location header, for redirects. */
    location?: string;
    /** Response headers: an exact value, or "*" for present with any value. */
    headers?: Record<string, string>;
    /** JSON fields (dotted paths) that must be non-empty strings. */
    jsonFields?: string[];
    /** Exact JSON values by dotted path, e.g. { "remaining": 4, "items.0.id": "a" }. */
    json?: Record<string, unknown>;
    /** Array lengths by dotted path, e.g. { "items": 10 }. */
    jsonLength?: Record<string, number>;
    /** Two captured values that must differ. */
    distinct?: [string, string];
  };
}

/** One kind of request in the load test. `{n}` is replaced with the request's number. */
export interface LoadRequest {
  weight: number;
  method: HttpMethod;
  path: string;
  time?: number;
  headers?: Record<string, string>;
  body?: string;
  expectStatus: number[];
}

/** A lab where the learner builds a running HTTP service instead of a program. */
export interface ServiceSpec {
  port: number;
  endpoints: readonly { method: HttpMethod; path: string; description: string; statuses: string }[];
  /** Requests sent by Run. Hidden tests live only in the runner. */
  samples: readonly ServiceRequest[];
  load: {
    /** Requests sent once before the load, e.g. to create data the load reads. */
    setup: readonly ServiceRequest[];
    rps: number;
    seconds: number;
    mix: readonly LoadRequest[];
  };
  targets: { p95Ms: number; maxErrorRate: number };
}

export type Track = 'System design' | 'Low-level design';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface InterviewReferences {
  reference: string;
  reports: readonly { company: string; url: string }[];
}

/** A lab as loaded from content/labs/<slug>/lab.json, with its starters built. */
export interface Lab {
  slug: string;
  title: string;
  track: Track;
  difficulty: Difficulty;
  topics: readonly string[];
  intro: string;
  requirements: readonly string[];
  scale: readonly string[];
  questions: readonly string[];
  review: readonly string[];
  service?: ServiceSpec;
  steps?: readonly string[];
  example?: string;
  interview?: InterviewReferences;
  /** Starter files for each language the lab supports, in display order. Keys are draft keys. */
  starters: Partial<Record<LanguageId, Record<string, string>>>;
  /** The draft key of the file that runs first, per language. */
  entryFiles: Partial<Record<LanguageId, string>>;
}

/** A lab on the roadmap: shown as coming soon, with no workspace yet. */
export interface PlannedLab {
  title: string;
  track: Track;
  difficulty: Difficulty;
  topics: readonly string[];
}

export interface Catalog {
  labs: readonly Lab[];
  systemLabs: readonly Lab[];
  lldModules: readonly { id: string; title: string; lessons: readonly Lab[] }[];
  lldLabs: readonly Lab[];
  plannedLabs: readonly PlannedLab[];
  findLab(slug: string): Lab | undefined;
}

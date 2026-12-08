import type { Lab } from './lab.ts';

// Languages a learner can write a lab in. Each lab lists the ones it supports through its
// starters, built from content/starters when the content is loaded.
export const languages = [
  { id: 'typescript', label: 'TypeScript', short: 'TS', editor: 'typescript' },
  { id: 'javascript', label: 'JavaScript', short: 'JS', editor: 'javascript' },
  { id: 'python', label: 'Python', short: 'PY', editor: 'python' },
  { id: 'java', label: 'Java', short: 'JAVA', editor: 'java' },
  { id: 'csharp', label: 'C#', short: 'C#', editor: 'csharp' },
  { id: 'go', label: 'Go', short: 'GO', editor: 'go' },
  { id: 'cpp', label: 'C++', short: 'C++', editor: 'cpp' },
] as const;

export type Language = (typeof languages)[number];
export type LanguageId = Language['id'];

export const languageIds = languages.map(language => language.id) as [LanguageId, ...LanguageId[]];

export function findLanguage(id: string | undefined): Language {
  return languages.find(language => language.id === id) ?? languages[0];
}

/** Draft keys for most files are prefixed with the language id, e.g. `python/solution.py`. */
export function fileName(key: string) {
  return key.slice(key.indexOf('/') + 1);
}

/** Languages a lab can be written in, the first being the default. */
export function labLanguages(lab: Lab): readonly LanguageId[] {
  return Object.keys(lab.starters) as LanguageId[];
}

/** Starter files for a language, keyed the way drafts store them. */
export function starterFiles(lab: Lab, id: LanguageId): Record<string, string> {
  return { ...lab.starters[id] };
}

/** Every file key a lab's drafts may hold, across all of its languages. */
export function allowedFiles(lab: Lab) {
  return new Set(labLanguages(lab).flatMap(id => Object.keys(lab.starters[id] ?? {})));
}

/** The draft key of the file that runs first. */
export function entryFile(lab: Lab, id: LanguageId) {
  return lab.entryFiles[id] ?? Object.keys(lab.starters[id] ?? {})[0];
}

import type { Lab } from './lab.ts';

// Languages a learner can write a lab in. TypeScript uses the lab's own starter files;
// every other language gets one starter file built from the lab brief.
export const languages = [
  { id: 'typescript', label: 'TypeScript', short: 'TS', editor: 'typescript', formattable: true },
  { id: 'javascript', label: 'JavaScript', short: 'JS', editor: 'javascript', formattable: true },
  { id: 'python', label: 'Python', short: 'PY', editor: 'python', formattable: false },
  { id: 'java', label: 'Java', short: 'JAVA', editor: 'java', formattable: false },
  { id: 'csharp', label: 'C#', short: 'C#', editor: 'csharp', formattable: false },
  { id: 'go', label: 'Go', short: 'GO', editor: 'go', formattable: false },
  { id: 'cpp', label: 'C++', short: 'C++', editor: 'cpp', formattable: false },
] as const;

export type Language = (typeof languages)[number];
export type LanguageId = Language['id'];

export const languageIds = languages.map(language => language.id) as [LanguageId, ...LanguageId[]];

export function findLanguage(id: string | undefined): Language {
  return languages.find(language => language.id === id) ?? languages[0];
}

/** Draft keys for non-TypeScript files are prefixed with the language id, e.g. `python/solution.py`. */
export function fileName(key: string) {
  return key.slice(key.indexOf('/') + 1);
}

function brief(lab: Lab, comment: (line: string) => string) {
  return [
    lab.title,
    '',
    lab.intro,
    '',
    'Requirements:',
    ...lab.requirements.map(requirement => `- ${requirement}`),
  ].map(comment).join('\n');
}

const starters: Record<Exclude<LanguageId, 'typescript'>, (lab: Lab) => [string, string]> = {
  javascript: lab => ['solution.js', `${brief(lab, line => `// ${line}`.trimEnd())}\n\nexport class Solution {\n  // Model the classes and methods your design needs.\n}\n`],
  python: lab => ['solution.py', `${brief(lab, line => `# ${line}`.trimEnd())}\n\n\nclass Solution:\n    """Model the classes and methods your design needs."""\n\n    pass\n`],
  java: lab => ['Solution.java', `${brief(lab, line => `// ${line}`.trimEnd())}\n\npublic class Solution {\n    // Model the classes and methods your design needs.\n}\n`],
  csharp: lab => ['Solution.cs', `${brief(lab, line => `// ${line}`.trimEnd())}\n\npublic class Solution\n{\n    // Model the classes and methods your design needs.\n}\n`],
  go: lab => ['solution.go', `${brief(lab, line => `// ${line}`.trimEnd())}\n\npackage solution\n\n// Solution holds the types and methods your design needs.\ntype Solution struct{}\n`],
  cpp: lab => ['solution.cpp', `${brief(lab, line => `// ${line}`.trimEnd())}\n\nclass Solution {\npublic:\n    // Model the classes and methods your design needs.\n};\n`],
};

/** Starter files for a language, keyed the way drafts store them. */
export function starterFiles(lab: Lab, id: LanguageId): Record<string, string> {
  if (id === 'typescript') return { ...lab.starter };
  const [name, source] = starters[id](lab);
  return { [`${id}/${name}`]: source };
}

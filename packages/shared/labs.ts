import type { Lab } from './lab.ts';
import { lldLabs } from './lld.ts';

export type { Lab } from './lab.ts';
export { lldLabs, lldModules } from './lld.ts';
export { languages, languageIds, findLanguage, fileName, starterFiles, type Language, type LanguageId } from './languages.ts';

export const urlShortener = {
  slug: 'url-shortener',
  title: 'Design a URL shortener',
  track: 'System design' as const,
  difficulty: 'Easy' as const,
  topics: ['Hashing', 'Caching', 'Read-heavy traffic'],
  intro: 'Design a service that turns long URLs into short, shareable links and redirects visitors to their original destinations.',
  requirements: [
    'Accept an HTTP or HTTPS URL and return a unique short link.',
    'Redirect visitors to the original URL when a short link is resolved.',
    'Return a clear result for missing or expired links.',
  ],
  scale: ['1 million new links per day', '100 redirects per new link', 'Links expire after 1 year'],
  questions: [
    'How will you generate short codes and handle collisions?',
    'Which parts of the redirect path need to scale independently?',
    'How will an expired link behave if it is still cached?',
  ],
  review: [
    'I traced link creation and redirects on the diagram.',
    'I defined the service and repository contracts.',
    'I described how collisions and expired links are handled.',
  ],
  entryFile: 'link-service.ts',
  starter: {
    'short-link.ts': 'export interface ShortLink {\n  code: string;\n  destination: string;\n  expiresAt: Date;\n}\n',
    'link-repository.ts': "import type { ShortLink } from './short-link';\n\nexport interface LinkRepository {\n  // Define the operations your service needs.\n}\n",
    'link-service.ts': "import type { LinkRepository } from './link-repository';\n\nexport class LinkService {\n  constructor(private readonly links: LinkRepository) {}\n\n  // Define how to create and resolve a link.\n}\n",
  },
} satisfies Lab;

export const systemLabs = [urlShortener];
export const labs: readonly Lab[] = [...systemLabs, ...lldLabs];

// Exercises on the roadmap. They appear in the catalog as coming soon and have no workspace yet.
export const plannedLabs = [
  { title: 'Design a rate limiter', track: 'System design', difficulty: 'Medium', topics: ['Token bucket', 'Distributed counters'] },
  { title: 'Design a news feed', track: 'System design', difficulty: 'Medium', topics: ['Fan-out', 'Ranking', 'Pagination'] },
  { title: 'Design a chat service', track: 'System design', difficulty: 'Hard', topics: ['WebSockets', 'Presence', 'Message ordering'] },
  { title: 'Design an LRU cache', track: 'Low-level design', difficulty: 'Medium', topics: ['Data structures', 'Generics'] },
] as const;

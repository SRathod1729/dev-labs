export interface Lab {
  slug: string;
  title: string;
  track: 'System design' | 'Low-level design';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topics: readonly string[];
  intro: string;
  requirements: readonly string[];
  scale: readonly string[];
  questions: readonly string[];
  review: readonly string[];
  entryFile?: string;
  starter: Readonly<Record<string, string>>;
}

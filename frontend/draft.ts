import type { ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';

export type Scene = Pick<ExcalidrawInitialDataState, 'elements' | 'files'>;
export type Draft = { scene: Scene; snippets: Record<string, string>; review: boolean[] };
export type SavedDraft = { draft: Draft; revision: number; scope: string };

import type { ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';
import type { LanguageId } from '@dev-labs/shared/labs';

export type Scene = Pick<ExcalidrawInitialDataState, 'elements' | 'files'>;
export type Draft = { scene: Scene; snippets: Record<string, string>; review: boolean[]; language?: LanguageId };
export type SavedDraft = { draft: Draft; revision: number; scope: string };

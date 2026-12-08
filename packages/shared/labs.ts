// Client-safe types and helpers. Lab data itself is loaded on the server by ./content.ts.
export type { Catalog, Difficulty, HttpMethod, Lab, LoadRequest, PlannedLab, ServiceRequest, ServiceSpec, Track } from './lab.ts';
export { allowedFiles, entryFile, fileName, findLanguage, labLanguages, languageIds, languages, starterFiles, type Language, type LanguageId } from './languages.ts';

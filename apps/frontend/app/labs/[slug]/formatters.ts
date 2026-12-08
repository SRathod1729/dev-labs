import type { BeforeMount } from '@monaco-editor/react';
import clangPackage from '@wasm-fmt/clang-format/package.json';
import gofmtPackage from '@wasm-fmt/gofmt/package.json';
import ruffPackage from '@wasm-fmt/ruff_fmt/package.json';

type Monaco = Parameters<BeforeMount>[0];
type Format = (source: string) => string;

// Monaco formats TypeScript and JavaScript itself. The other languages use WebAssembly builds of
// clang-format, Ruff, and gofmt, loaded on first use from the same CDN that serves Monaco.
const wasm = (name: string, version: string, file: string) => `https://cdn.jsdelivr.net/npm/@wasm-fmt/${name}@${version}/${file}`;
const clangStyle = '{BasedOnStyle: Google, IndentWidth: 4, AccessModifierOffset: -4, ColumnLimit: 100}';

let clang: Promise<typeof import('@wasm-fmt/clang-format/web')> | undefined;
function loadClang() {
  return clang ??= import('@wasm-fmt/clang-format/web').then(async module => {
    await module.default(wasm('clang-format', clangPackage.version, 'clang-format.wasm'));
    return module;
  }).catch(error => { clang = undefined; throw error; });
}

const loaders: Record<string, () => Promise<Format>> = {
  cpp: () => loadClang().then(({ format }) => source => format(source, 'main.cpp', clangStyle)),
  java: () => loadClang().then(({ format }) => source => format(source, 'main.java', clangStyle)),
  csharp: () => loadClang().then(({ format }) => source => format(source, 'main.cs', '{BasedOnStyle: Microsoft}')),
  python: () => import('@wasm-fmt/ruff_fmt/web').then(async module => {
    await module.default(wasm('ruff_fmt', ruffPackage.version, 'ruff_fmt_bg.wasm'));
    return source => module.format(source, 'main.py');
  }),
  go: () => import('@wasm-fmt/gofmt/web').then(async module => {
    await module.default(wasm('gofmt', gofmtPackage.version, 'gofmt.wasm'));
    return source => module.format(source);
  }),
};

const formatters = new Map<string, Promise<Format>>();
function formatter(language: string) {
  let loaded = formatters.get(language);
  if (!loaded) {
    loaded = loaders[language]();
    loaded.catch(() => formatters.delete(language));
    formatters.set(language, loaded);
  }
  return loaded;
}

/** The editor shows formatting failures (usually a syntax error) through this listener. */
let reportError: (message: string) => void = () => {};
export function onFormatError(listener: (message: string) => void) {
  reportError = listener;
  return () => { if (reportError === listener) reportError = () => {}; };
}

let registered = false;
/** Register the WebAssembly formatters with Monaco once per page. */
export function registerFormatters(monaco: Monaco) {
  if (registered) return;
  registered = true;
  for (const language of Object.keys(loaders)) {
    monaco.languages.registerDocumentFormattingEditProvider(language, {
      async provideDocumentFormattingEdits(model: import('monaco-editor').editor.ITextModel) {
        try {
          const format = await formatter(language);
          const text = format(model.getValue());
          return text === model.getValue() ? [] : [{ range: model.getFullModelRange(), text }];
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          reportError(/fetch|network|wasm|instantiate/i.test(detail)
            ? 'The formatter could not load. Check your connection and try again.'
            : `Could not format: ${detail.split('\n')[0]}`);
          return [];
        }
      },
    });
  }
}

'use client';

import MonacoEditor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { useTheme } from '../../theme-toggle';

type Monaco = Parameters<BeforeMount>[0];
type TypeScriptApi = typeof import('monaco-editor').typescript;
export type CodeEditor = Parameters<OnMount>[0];

/** Read a --dl-* token as Monaco expects it (#rrggbb or #rrggbbaa). */
function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--dl-${name}`).trim();
}

/** Monaco themes built from the current Dev Labs tokens, so the editor follows light and dark mode. */
function defineTheme(monaco: Monaco, mode: 'light' | 'dark') {
  const hex = (name: string) => token(name).replace('#', '');
  monaco.editor.defineTheme(`dev-labs-${mode}`, {
    base: mode === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: hex('color-ink-subtle'), fontStyle: 'italic' },
      { token: 'keyword', foreground: hex('color-accent') },
      { token: 'string', foreground: hex('color-success') },
      { token: 'number', foreground: hex('color-warning') },
      { token: 'type', foreground: hex('color-ink') },
      { token: 'type.identifier', foreground: hex('color-ink') },
      { token: 'delimiter', foreground: hex('color-ink-muted') },
    ],
    colors: {
      'editor.background': token('color-surface'),
      'editor.foreground': token('color-ink'),
      'editorLineNumber.foreground': token('color-ink-subtle'),
      'editorLineNumber.activeForeground': token('color-ink'),
      'editor.lineHighlightBackground': token('color-neutral'),
      'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': token('color-accent-soft-hover'),
      'editor.inactiveSelectionBackground': token('color-accent-soft'),
      'editorCursor.foreground': token('color-accent'),
      'editorIndentGuide.background1': token('color-line'),
      'editorIndentGuide.activeBackground1': token('color-line-strong'),
      'editorWidget.background': token('color-overlay'),
      'editorWidget.border': token('color-line'),
      'editorSuggestWidget.background': token('color-overlay'),
      'editorSuggestWidget.border': token('color-line'),
      'editorSuggestWidget.selectedBackground': token('color-accent-soft'),
      'editorHoverWidget.background': token('color-overlay'),
      'editorHoverWidget.border': token('color-line'),
      'focusBorder': token('color-focus'),
      'scrollbarSlider.background': token('color-neutral-hover'),
      'scrollbarSlider.hoverBackground': token('color-neutral-pressed'),
    },
  });
}

export default function Editor({ file, language, value, onChange, onReady }: {
  file: string;
  language: string;
  value: string;
  onChange: (value: string) => void;
  onReady?: (editor: CodeEditor | null) => void;
}) {
  const mode = useTheme();
  const monacoRef = useRef<Monaco | null>(null);

  // Theme tokens change with the color mode, so rebuild the theme from the new values.
  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    defineTheme(monaco, mode);
    monaco.editor.setTheme(`dev-labs-${mode}`);
  }, [mode]);

  useEffect(() => () => onReady?.(null), [onReady]);

  const beforeMount: BeforeMount = monaco => {
    monacoRef.current = monaco;
    defineTheme(monaco, mode);
    // Newer Monaco builds move the TypeScript API from `languages.typescript` to `typescript`.
    const ts = ('typescript' in monaco ? monaco.typescript : undefined) as TypeScriptApi | undefined
      ?? (monaco.languages as unknown as { typescript?: TypeScriptApi }).typescript;
    if (!ts?.typescriptDefaults) return;
    // Lab files are standalone exercises, so skip "cannot find module" noise between them.
    for (const defaults of [ts.typescriptDefaults, ts.javascriptDefaults]) {
      defaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false, diagnosticCodesToIgnore: [2307, 2792] });
      defaults.setCompilerOptions({ ...defaults.getCompilerOptions(), target: ts.ScriptTarget.ES2020, strict: true, allowNonTsExtensions: true });
    }
  };

  const onMount: OnMount = editor => {
    onReady?.(editor);
    // Monaco measures glyphs once; measure again after Geist Mono finishes loading.
    void document.fonts.ready.then(() => monacoRef.current?.editor.remeasureFonts());
  };

  return <MonacoEditor
    path={file}
    language={language}
    value={value}
    theme={`dev-labs-${mode}`}
    beforeMount={beforeMount}
    onMount={onMount}
    onChange={next => onChange(next ?? '')}
    loading={<p className="loading">Loading editor…</p>}
    options={{
      ariaLabel: `Edit ${file}`,
      fontFamily: '"Geist Mono Variable", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 20,
      fontLigatures: false,
      minimap: { enabled: false },
      padding: { top: 12, bottom: 12 },
      scrollBeyondLastLine: false,
      renderLineHighlight: 'line',
      tabSize: 2,
      formatOnPaste: true,
      automaticLayout: true,
      smoothScrolling: true,
      scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
      overviewRulerBorder: false,
      hideCursorInOverviewRuler: true,
      guides: { indentation: true },
      bracketPairColorization: { enabled: false },
      fixedOverflowWidgets: true,
    }}
  />;
}

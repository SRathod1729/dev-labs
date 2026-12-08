'use client';

import { X } from 'lucide-react';
import MonacoEditor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Button, CommandPalette, ContextMenu, type Command, type ContextMenuItem } from '../../../components';
import { useTheme } from '../../theme-toggle';
import { onFormatError, registerFormatters } from './formatters';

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
      'widget.shadow': '#00000000',
      'widget.border': token('color-line'),

      // Right-click menu
      'menu.background': token('color-overlay'),
      'menu.foreground': token('color-ink'),
      'menu.border': token('color-line'),
      'menu.selectionBackground': token('color-neutral'),
      'menu.selectionForeground': token('color-ink'),
      'menu.separatorBackground': token('color-line'),

      // Command palette (F1) and find box
      'quickInput.background': token('color-overlay'),
      'quickInput.foreground': token('color-ink'),
      'quickInputTitle.background': token('color-overlay'),
      'quickInputList.focusBackground': token('color-accent-soft'),
      'quickInputList.focusForeground': token('color-ink'),
      'pickerGroup.foreground': token('color-accent'),
      'pickerGroup.border': token('color-line'),
      'list.hoverBackground': token('color-neutral'),
      'list.activeSelectionBackground': token('color-accent-soft'),
      'list.activeSelectionForeground': token('color-ink'),
      'list.focusOutline': '#00000000',
      'list.highlightForeground': token('color-accent'),
      'input.background': token('color-surface'),
      'input.foreground': token('color-ink'),
      'input.border': token('color-line-strong'),
      'input.placeholderForeground': token('color-ink-subtle'),
      'inputOption.activeBackground': token('color-accent-soft'),
      'inputOption.activeBorder': token('color-accent'),
      'keybindingLabel.background': token('color-neutral'),
      'keybindingLabel.foreground': token('color-ink-muted'),
      'keybindingLabel.border': token('color-line'),
      'keybindingLabel.bottomBorder': token('color-line'),
      'descriptionForeground': token('color-ink-muted'),
      'editor.findMatchBackground': token('color-accent-soft-hover'),
      'editor.findMatchHighlightBackground': token('color-accent-soft'),

      // Brackets stay neutral instead of Monaco's gold
      'editorBracketHighlight.foreground1': token('color-ink-muted'),
      'editorBracketHighlight.foreground2': token('color-ink-muted'),
      'editorBracketHighlight.foreground3': token('color-ink-muted'),
      'editorBracketMatch.background': token('color-accent-soft'),
      'editorBracketMatch.border': token('color-accent'),
    },
  });
}

const mod = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+';

// Shortcuts for common commands; Monaco does not expose its keybinding labels publicly.
const shortcuts: Record<string, string> = {
  'editor.action.formatDocument': 'Shift+Alt+F',
  'editor.action.commentLine': `${mod}/`,
  'editor.action.changeAll': `${mod}F2`,
  'editor.action.rename': 'F2',
  'actions.find': `${mod}F`,
  'editor.action.startFindReplaceAction': `${mod}H`,
  'editor.action.selectHighlights': `${mod}Shift+L`,
  'editor.action.addSelectionToNextFindMatch': `${mod}D`,
  'editor.action.copyLinesDownAction': 'Shift+Alt+↓',
  'editor.action.moveLinesUpAction': 'Alt+↑',
  'editor.action.moveLinesDownAction': 'Alt+↓',
  'editor.action.deleteLines': `${mod}Shift+K`,
  'editor.action.gotoLine': `${mod}G`,
  'editor.action.revealDefinition': 'F12',
  'editor.action.triggerSuggest': `${mod}Space`,
  'editor.foldAll': `${mod}K ${mod}0`,
  'editor.unfoldAll': `${mod}K ${mod}J`,
  'undo': `${mod}Z`,
  'redo': `${mod}Y`,
};

export default function Editor({ file, language, value, onChange, onReady, onRun }: {
  file: string;
  language: string;
  value: string;
  onChange: (value: string) => void;
  onReady?: (editor: CodeEditor | null) => void;
  /** Ctrl+Enter (Cmd+Enter on Mac) runs the code. */
  onRun?: () => void;
}) {
  const mode = useTheme();
  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<CodeEditor | null>(null);
  // Monaco keeps the first handler it is given, so it calls through a ref to the latest one.
  const runRef = useRef(onRun);
  useEffect(() => { runRef.current = onRun; }, [onRun]);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const [formatError, setFormatError] = useState('');
  useEffect(() => onFormatError(setFormatError), []);
  const [commands, setCommands] = useState<Command[] | null>(null);
  const closeCommands = useCallback(() => {
    setCommands(null);
    editorRef.current?.focus();
  }, []);

  // Our command palette lists the editor's real actions, replacing Monaco's quick-command widget.
  const openCommands = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const seen = new Set<string>();
    setCommands(editor.getSupportedActions()
      .filter(action => action.id !== 'editor.action.quickCommand' && action.label && action.isSupported())
      .filter(action => !seen.has(action.label) && seen.add(action.label))
      .sort((a, b) => a.label.localeCompare(b.label))
      .map(action => ({ id: action.id, label: action.label, shortcut: shortcuts[action.id], run: () => { editor.focus(); void action.run(); } })));
  }, []);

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
    registerFormatters(monaco);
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

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyCode.F1, openCommands);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyP, openCommands);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.());
    onReady?.(editor);
    // Monaco measures glyphs once; measure again after Geist Mono finishes loading.
    void document.fonts.ready.then(() => monacoRef.current?.editor.remeasureFonts());
  };

  // Monaco's own right-click menu is off (contextmenu: false); this opens ours instead.
  function openMenu(event: MouseEvent) {
    const editor = editorRef.current;
    if (!editor) return;
    event.preventDefault();
    let { clientX: x, clientY: y } = event;
    if (x === 0 && y === 0) {
      // Opened from the keyboard (Shift+F10 or the menu key): place it at the cursor.
      const caret = editor.getScrolledVisiblePosition(editor.getPosition() ?? { lineNumber: 1, column: 1 });
      const box = editor.getDomNode()?.getBoundingClientRect();
      x = (box?.left ?? 0) + (caret?.left ?? 0);
      y = (box?.top ?? 0) + (caret?.top ?? 0) + (caret?.height ?? 0);
    }
    setMenu({ x, y });
  }

  function run(action: string) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    void editor.getAction(action)?.run();
  }

  const hasSelection = () => !(editorRef.current?.getSelection()?.isEmpty() ?? true);
  const menuItems: ContextMenuItem[] = [
    { label: 'Cut', shortcut: `${mod}X`, isDisabled: !hasSelection(), onSelect: () => run('editor.action.clipboardCutAction') },
    { label: 'Copy', shortcut: `${mod}C`, isDisabled: !hasSelection(), onSelect: () => run('editor.action.clipboardCopyAction') },
    { label: 'Paste', shortcut: `${mod}V`, onSelect: () => run('editor.action.clipboardPasteAction') },
    'separator',
    { label: 'Rename all occurrences', shortcut: `${mod}F2`, onSelect: () => run('editor.action.changeAll') },
    { label: 'Format document', shortcut: 'Shift+Alt+F', onSelect: () => run('editor.action.formatDocument') },
    'separator',
    { label: 'Find', shortcut: `${mod}F`, onSelect: () => run('actions.find') },
    { label: 'All commands', shortcut: 'F1', onSelect: openCommands },
  ];

  return <div className="code-editor" onContextMenu={openMenu}>
    <MonacoEditor
    path={file}
    language={language}
    value={value}
    theme={`dev-labs-${mode}`}
    beforeMount={beforeMount}
    onMount={onMount}
    onChange={next => { setFormatError(''); onChange(next ?? ''); }}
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
      contextmenu: false,
    }}
    />
    {formatError && <p className="format-error" role="alert">{formatError}
      <Button appearance="subtle" spacing="compact" aria-label="Dismiss" iconBefore={<X size={16} aria-hidden />} onClick={() => setFormatError('')} /></p>}
    {commands && <CommandPalette label="Editor commands" commands={commands} onClose={closeCommands} />}
    {menu && <ContextMenu label="Editor actions" x={menu.x} y={menu.y} items={menuItems} onClose={closeMenu} />}
  </div>;
}

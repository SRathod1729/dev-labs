'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AlignLeft, BookOpen, Check, ChevronRight, ChevronDown, CircleAlert, Code2, Download, Layers3, PencilRuler, X } from 'lucide-react';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import ComponentPalette from './component-palette';
import type { ArchitectureComponent } from './components';
import { fileName, findLanguage, languages, starterFiles, type Lab, type LanguageId } from '@dev-labs/shared/labs';
import type { CodeEditor } from './editor';
import type { Draft, SavedDraft, Scene } from '../../../draft';
import { BrandLink } from '../../brand-link';
import { ThemeToggle } from '../../theme-toggle';
import { Button, Heading, Lozenge, PaneDivider, Select, Tabs } from '../../../components';

const Diagram = dynamic(() => import('./canvas'), { ssr: false, loading: () => <p className="loading">Loading canvas…</p> });
const Editor = dynamic(() => import('./editor'), { ssr: false, loading: () => <p className="loading">Loading editor…</p> });

const difficultyAppearance = { Easy: 'success', Medium: 'moved', Hard: 'removed' } as const;

const problemPane = { initial: 38, min: 26, max: 56 };

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The draft service is unavailable.';
}

async function responseData<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'The draft service is unavailable.');
  return data;
}

export default function Workspace({ lab }: { lab: Lab }) {
  const isLld = lab.track === 'Low-level design';
  const catalogHref = isLld ? '/labs/lld' : '/labs';
  const catalogTitle = isLld ? 'LLD labs' : 'Lab catalog';
  const endpoint = `/api/labs/${lab.slug}/draft`;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [exportError, setExportError] = useState('');
  const [tab, setTab] = useState<'hld' | 'lld'>(isLld ? 'lld' : 'hld');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteToggle = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const [brief, setBrief] = useState(true);
  const [briefTab, setBriefTab] = useState(0);
  const [problemWidth, setProblemWidth] = useState(problemPane.initial);
  const [file, setFile] = useState(() => lab.entryFile ?? Object.keys(lab.starter)[0]);
  const [diagramApi, setDiagramApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [codeEditor, setCodeEditor] = useState<CodeEditor | null>(null);
  const language = findLanguage(draft?.language);
  const files = Object.keys(starterFiles(lab, language.id));
  const activeFile = files.includes(file) ? file : files[0];
  const revision = useRef(0);
  const scope = useRef('');
  const initialRequest = useRef<Promise<SavedDraft> | null>(null);
  const dirty = draft !== saved;

  const load = useCallback(async () => {
    setLoadError('');
    initialRequest.current ??= fetch(endpoint, { cache: 'no-store' }).then(responseData<SavedDraft>);
    try {
      const loaded = await initialRequest.current;
      revision.current = loaded.revision;
      scope.current = loaded.scope;
      setSaved(loaded.draft);
      setDraft(loaded.draft);
    } catch (error) {
      initialRequest.current = null;
      setLoadError(errorMessage(error));
    }
  }, [endpoint]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!draft || !dirty || busy || saveError) return;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const result = await fetch(endpoint, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ draft, revision: revision.current, scope: scope.current }),
        }).then(responseData<{ revision: number }>);
        revision.current = result.revision;
        setSaved(draft);
      } catch (error) { setSaveError(errorMessage(error)); }
      finally { setBusy(false); }
    }, 425);
    return () => clearTimeout(timer);
  }, [draft, dirty, busy, saveError, endpoint]);

  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);

  const setScene = useCallback((scene: Scene) => {
    setDraft(current => current && { ...current, scene });
  }, []);

  function changeTab(next: 'hld' | 'lld') {
    setTab(next);
    setExportError('');
  }

  // Switching keeps every language's files in the draft, so switching back restores earlier work.
  function changeLanguage(next: LanguageId) {
    const starter = starterFiles(lab, next);
    setDraft(current => current && { ...current, language: next, snippets: { ...starter, ...current.snippets } });
    setFile(next === 'typescript' ? lab.entryFile ?? Object.keys(starter)[0] : Object.keys(starter)[0]);
  }

  function closePalette() {
    setPaletteOpen(false);
    paletteToggle.current?.focus();
  }

  async function addComponent(component: ArchitectureComponent) {
    if (!diagramApi) return;
    setExportError('');
    try {
      const { insertComponent } = await import('./canvas');
      await insertComponent(diagramApi, component);
      setAnnouncement(`${component.name} added to the canvas.`);
      if (window.matchMedia('(max-width: 850px)').matches) closePalette();
    } catch {
      setExportError('Could not insert the component. Try again.');
    }
  }

  async function exportWork(format: 'png' | 'excalidraw' | 'snippet') {
    setExportError('');
    try {
      const { download, exportDiagram } = await import('./canvas');
      if (format === 'snippet' && draft) {
        download(new Blob([draft.snippets[activeFile]], { type: 'text/plain;charset=utf-8' }), fileName(activeFile));
      } else if (format !== 'snippet' && diagramApi) {
        await exportDiagram(diagramApi, format, lab.slug);
      }
    } catch {
      setExportError('Could not export. Add a shape to the canvas or try again.');
    }
  }

  const hasElements = draft?.scene.elements?.some(element => !element.isDeleted);
  const checked = draft?.review.filter(Boolean).length ?? 0;
  return <div className="workspace">
    <header className="workspace-bar">
      <BrandLink />
      <span className="bar-divider" aria-hidden />
      <nav className="workspace-breadcrumb" aria-label="Lab breadcrumb">
        <Link href={catalogHref} aria-label={catalogTitle} title={catalogTitle}><BookOpen size={16} aria-hidden /><span>{catalogTitle}</span></Link>
        <ChevronRight size={14} aria-hidden />
        <h1>{lab.title}</h1>
      </nav>
      <span className={`save-status ${saveError ? 'save-error' : ''}`} role="status">
        {saveError ? <><CircleAlert size={15} /> Save failed</> : !draft ? 'Loading…' : dirty ? 'Saving…' : <><Check size={15} /> Saved</>}
      </span>
      <ThemeToggle />
    </header>

    {saveError && <div className="error-bar" role="alert">{saveError}<button onClick={() => setSaveError('')}>Retry save</button></div>}
    <main className={brief ? 'lab-layout' : 'lab-layout brief-closed'} style={{ '--problem-width': `${problemWidth}%` } as CSSProperties}>
      {brief && <aside className="brief problem-panel" id="exercise-brief" aria-label="Problem and design review">
        <Tabs id="exercise-details" tabs={['Problem', 'Design review']} selected={briefTab} onChange={setBriefTab}>
          {briefTab === 0 ? <div className="brief-body">
            <div className="problem-title">
              <p>{lab.track}</p>
              <Heading size="large" as="h2" id="problem-title">{lab.title}</Heading>
              <div className="problem-tags">
                <Lozenge appearance={difficultyAppearance[lab.difficulty]}>{lab.difficulty}</Lozenge>
                {lab.topics.filter(topic => topic !== lab.title).map(topic => <span key={topic}>{topic}</span>)}
              </div>
            </div>
            <p className="brief-intro">{lab.intro}</p>
            <section><Heading size="small" as="h3">Requirements</Heading><ul>{lab.requirements.map(item => <li key={item}>{item}</li>)}</ul></section>
            {lab.scale.length > 0 && <section><Heading size="small" as="h3">Scale assumptions</Heading><ul>{lab.scale.map(item => <li key={item}>{item}</li>)}</ul></section>}
          </div> : <div className="brief-body review-body">
            <div className="review-heading">
              <Heading size="medium" as="h2">Design review</Heading>
              <span className="review-progress">{checked} of {lab.review.length} checked</span>
            </div>
            {lab.questions.length > 0 && <section>
              <Heading size="xsmall" as="h3">Questions to consider</Heading>
              <ul>{lab.questions.map(item => <li key={item}>{item}</li>)}</ul>
            </section>}
            <section className="review">
              <Heading size="xsmall" as="h3">Self-review checklist</Heading>
              {lab.review.map((item, index) => <label key={item}><input type="checkbox" disabled={!draft} checked={draft?.review[index] ?? false}
                onChange={event => {
                  const selected = event.target.checked;
                  setDraft(current => current && { ...current, review: current.review.map((value, key) => key === index ? selected : value) });
                }} />{item}</label>)}
            </section>
          </div>}
        </Tabs>
        <Button appearance="subtle" spacing="compact" className="panel-icon" aria-label="Hide problem panel"
          onClick={() => setBrief(false)} iconBefore={<X size={16} aria-hidden />} />
      </aside>}

      {brief && <PaneDivider orientation="vertical" label="Resize problem pane" controls="exercise-brief"
        value={problemWidth} {...problemPane} onResize={setProblemWidth} />}

      <section className="work-area problem-panel" aria-label="Lab workspace">
        <div className="toolbar">
          <div className="tab-group" aria-label="Design view">
            {!brief && <button className="icon reveal" aria-label="Show problem" aria-controls="exercise-brief" onClick={() => setBrief(true)}><BookOpen size={17} /></button>}
            <button className="tab" aria-pressed={tab === 'hld'} onClick={() => changeTab('hld')}><PencilRuler size={16} /> {isLld ? 'UML' : 'HLD'} <span>Canvas</span></button>
            <button className="tab" aria-pressed={tab === 'lld'} onClick={() => changeTab('lld')}><Code2 size={16} /> {isLld ? 'Code' : 'LLD'} <span>Editor</span></button>
          </div>
          {tab === 'hld' ? <div className="hld-actions"><button className="export-button component-toggle" ref={paletteToggle}
            disabled={!diagramApi} aria-expanded={paletteOpen} aria-controls="hld-components" onClick={() => setPaletteOpen(open => !open)}>
            <Layers3 size={15} /> Components
          </button><details className="export-menu">
            <summary aria-label="Export diagram"><Download size={15} /> <span>Export diagram</span> <ChevronDown size={13} /></summary>
            <div className="menu-options">
              <button disabled={!diagramApi || !hasElements} onClick={event => { event.currentTarget.closest('details')!.open = false; void exportWork('png'); }}>Download PNG</button>
              <button disabled={!diagramApi} onClick={event => { event.currentTarget.closest('details')!.open = false; void exportWork('excalidraw'); }}>Download Excalidraw file</button>
              {!hasElements && <small>Draw a shape to enable PNG export.</small>}
            </div>
          </details></div> : <div className="code-actions">
            <Select className="language-select" isCompact aria-label="Language" disabled={!draft}
              options={languages.map(({ id, label }) => ({ value: id, label }))} value={language.id}
              onChange={id => id && changeLanguage(id as LanguageId)} />
            <Button spacing="compact" iconBefore={<AlignLeft size={16} aria-hidden />} isDisabled={!codeEditor || !language.formattable}
              title={language.formattable ? 'Format document (Shift+Alt+F)' : `Formatting is available for TypeScript and JavaScript`}
              onClick={() => void codeEditor?.getAction('editor.action.formatDocument')?.run()}><span>Format</span></Button>
            <Button spacing="compact" iconBefore={<Download size={16} aria-hidden />} isDisabled={!draft} onClick={() => void exportWork('snippet')}><span>Download</span></Button>
          </div>}
        </div>
        {exportError && <p className="error-bar" role="alert">{exportError}</p>}
        {loadError && <div className="loading" role="alert">{loadError} <button onClick={() => void load()}>Retry</button></div>}
        {!draft && !loadError && <p className="loading">Loading draft…</p>}
        {draft && <div className="hld-layout" hidden={tab !== 'hld'}>
          <div className="drawing-area">
            <Diagram scene={draft.scene} onChange={setScene} onReady={setDiagramApi} />
            {!hasElements && <p className="canvas-instruction">{isLld ? 'Sketch your classes first, then draw the calls in the scenario.' : 'Pick a component or draw your own. Connect elements with arrows.'}</p>}
          </div>
          {paletteOpen && <ComponentPalette onClose={closePalette} onInsert={component => void addComponent(component)} />}
          <span className="sr-only" role="status">{announcement}</span>
        </div>}
        {draft && tab === 'lld' && <div className="ll-area">
          <nav className="files" aria-label={`${language.label} files`}>{files.map(name => (
            <button key={name} aria-pressed={activeFile === name} onClick={() => setFile(name)}><span>{language.short}</span>{fileName(name)}</button>
          ))}</nav>
          <div className="editor"><Editor file={activeFile} language={language.editor} value={draft.snippets[activeFile] ?? ''}
            onReady={setCodeEditor} onChange={value =>
              setDraft(current => current && { ...current, snippets: { ...current.snippets, [activeFile]: value } })} /></div>
        </div>}
      </section>
    </main>
  </div>;
}

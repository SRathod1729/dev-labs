'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, ChevronRight, ChevronDown, CircleAlert, Code2, Download, Layers3, PencilRuler, X } from 'lucide-react';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import ComponentPalette from './component-palette';
import type { ArchitectureComponent } from './components';
import type { Lab } from '@dev-labs/shared/labs';
import type { Draft, SavedDraft, Scene } from '../../../draft';
import { BrandLink } from '../../brand-link';
import { ThemeToggle } from '../../theme-toggle';

const Diagram = dynamic(() => import('./canvas'), { ssr: false, loading: () => <p className="loading">Loading canvas…</p> });
const Editor = dynamic(() => import('./editor'), { ssr: false, loading: () => <p className="loading">Loading editor…</p> });

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The draft service is unavailable.';
}

async function responseData<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'The draft service is unavailable.');
  return data;
}

export default function Workspace({ lab, signedIn }: { lab: Lab; signedIn: boolean }) {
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
  const [tab, setTab] = useState<'hld' | 'lld'>('hld');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteToggle = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const [brief, setBrief] = useState(true);
  const [file, setFile] = useState(() => lab.entryFile ?? Object.keys(lab.starter)[0]);
  const [diagramApi, setDiagramApi] = useState<ExcalidrawImperativeAPI | null>(null);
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
        download(new Blob([draft.snippets[file]], { type: 'text/plain;charset=utf-8' }), file);
      } else if (format !== 'snippet' && diagramApi) {
        await exportDiagram(diagramApi, format, lab.slug);
      }
    } catch {
      setExportError('Could not export. Add a shape to the canvas or try again.');
    }
  }

  const hasElements = draft?.scene.elements?.some(element => !element.isDeleted);
  const checked = draft?.review.filter(Boolean).length ?? 0;
  return <div className={isLld ? 'workspace workspace-lld' : 'workspace'}>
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
    <main className={brief ? 'lab-layout' : 'lab-layout brief-closed'}>
      {brief && <aside className="brief" id="exercise-brief">
        <div className="brief-heading"><h2><BookOpen size={17} /> Exercise brief</h2><button className="icon" aria-label="Hide exercise brief" onClick={() => setBrief(false)}><X size={17} /></button></div>
        <div className="brief-body">
          <p className="brief-intro">{lab.intro}</p>
          <section><h3>Requirements</h3><ul>{lab.requirements.map(item => <li key={item}>{item}</li>)}</ul></section>
          {lab.scale.length > 0 && <section><h3>Scale assumptions</h3><ul>{lab.scale.map(item => <li key={item}>{item}</li>)}</ul></section>}
          <section className="guidance"><h3>Questions to consider</h3><ul>{lab.questions.map(item => <li key={item}>{item}</li>)}</ul></section>
          <section className="review">
            <div><h3>Self-review</h3><span>{checked}/{lab.review.length}</span></div>
            {lab.review.map((item, index) => <label key={item}><input type="checkbox" disabled={!draft} checked={draft?.review[index] ?? false}
              onChange={event => {
                const selected = event.target.checked;
                setDraft(current => current && { ...current, review: current.review.map((value, key) => key === index ? selected : value) });
              }} />{item}</label>)}
          </section>
        </div>
      </aside>}

      <section className="work-area" aria-label="Lab workspace">
        <div className="toolbar">
          <div className="tab-group" aria-label="Design view">
            {!brief && <button className="icon reveal" aria-label="Show exercise brief" aria-controls="exercise-brief" onClick={() => setBrief(true)}><BookOpen size={17} /></button>}
            <button className="tab" aria-pressed={tab === 'hld'} onClick={() => changeTab('hld')}><PencilRuler size={16} /> {isLld ? 'UML' : 'HLD'} <span>Canvas</span></button>
            <button className="tab" aria-pressed={tab === 'lld'} onClick={() => changeTab('lld')}><Code2 size={16} /> {isLld ? 'TypeScript' : 'LLD'} <span>Editor</span></button>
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
          </details></div> : <button className="export-button" disabled={!draft} onClick={() => void exportWork('snippet')}><Download size={15} /> <span>Download file</span></button>}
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
          <nav className="files" aria-label="TypeScript files">{Object.keys(lab.starter).map(name => (
            <button key={name} aria-pressed={file === name} onClick={() => setFile(name)}><span>TS</span>{name}</button>
          ))}</nav>
          <div className="editor"><Editor file={file} key={file} value={draft.snippets[file]} onChange={value =>
            setDraft(current => current && { ...current, snippets: { ...current.snippets, [file]: value } })} /></div>
        </div>}
      </section>
    </main>
    <footer className="workspace-footer"><Link href={catalogHref}><ArrowLeft size={14} /> {isLld ? catalogTitle : 'All labs'}</Link>
      {signedIn ? <Link href="/my-labs">Saved to your account · My labs</Link> :
        <span>Guest draft · This browser only. <Link href={`/sign-in?redirect_url=${encodeURIComponent('/labs/' + lab.slug)}`}>Sign in</Link></span>}</footer>
  </div>;
}

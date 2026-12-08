'use client';

import { Excalidraw, exportToBlob, serializeAsJSON } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI, ExcalidrawProps } from '@excalidraw/excalidraw/types';
import { useRef } from 'react';
import type { Scene } from '../../../draft';

export function download(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportDiagram(api: ExcalidrawImperativeAPI, format: 'png' | 'excalidraw', slug: string) {
  const elements = api.getSceneElements();
  const files = api.getFiles();
  const appState = api.getAppState();
  const file = format === 'png'
    ? await exportToBlob({ elements, files, appState, mimeType: 'image/png' })
    : new Blob([serializeAsJSON(elements, appState, files, 'local')], { type: 'application/json' });
  download(file, `${slug}.${format}`);
}

function signature(scene: Scene) {
  return JSON.stringify([
    scene.elements?.map(element => [element.id, element.version, element.versionNonce, element.isDeleted]) ?? [],
    Object.keys(scene.files ?? {}).sort(),
  ]);
}

export default function Diagram({ scene, onChange, onReady }: {
  scene: Scene;
  onChange: (scene: Scene) => void;
  onReady: (api: ExcalidrawImperativeAPI) => void;
}) {
  const initial = useRef(scene);
  const last = useRef(signature(scene));
  const change: NonNullable<ExcalidrawProps['onChange']> = (elements, _appState, files) => {
    const next = { elements, files };
    const fingerprint = signature(next);
    if (fingerprint === last.current) return;
    last.current = fingerprint;
    onChange(next);
  };
  return <Excalidraw
    initialData={{ ...initial.current, appState: { gridSize: 20, gridModeEnabled: true } }}
    onChange={change}
    excalidrawAPI={onReady}
    theme="light"
    UIOptions={{ canvasActions: { export: false, saveAsImage: false, saveToActiveFile: false, loadScene: false, toggleTheme: false } }}
  />;
}

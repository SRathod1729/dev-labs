'use client';

import { CaptureUpdateAction, convertToExcalidrawElements, Excalidraw, exportToBlob, serializeAsJSON, viewportCoordsToSceneCoords } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI, ExcalidrawProps } from '@excalidraw/excalidraw/types';
import { useRef } from 'react';
import type { ArchitectureComponent } from './components';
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

export function insertComponent(api: ExcalidrawImperativeAPI, component: ArchitectureComponent) {
  const state = api.getAppState();
  const center = viewportCoordsToSceneCoords({
    clientX: state.offsetLeft + state.width / 2,
    clientY: state.offsetTop + state.height / 2,
  }, state);
  const all = api.getSceneElementsIncludingDeleted();
  const width = component.boundary ? 300 : Math.max(170, component.name.length * 9 + 24);
  const height = component.boundary ? 170 : 72;
  const horizontal = width + 28;
  const vertical = height + 28;
  const positions = [
    [0, 0], [horizontal, 0], [-horizontal, 0], [0, vertical], [0, -vertical],
    [horizontal, vertical], [-horizontal, vertical], [horizontal, -vertical], [-horizontal, -vertical],
  ];
  const roomX = (state.width / state.zoom.value - width) / 2 - 18;
  const roomY = (state.height / state.zoom.value - height) / 2 - 65;
  const left = center.x - width / 2;
  const top = center.y - height / 2;
  const obstacles = all.filter(element => !element.isDeleted &&
    (element.type === 'rectangle' || element.type === 'ellipse' || element.type === 'diamond') &&
    element.strokeStyle !== 'dashed');
  const [dx, dy] = positions.find(([dx, dy]) =>
    Math.abs(dx) <= roomX && Math.abs(dy) <= roomY && !obstacles.some(element =>
      left + dx < element.x + element.width + 12 && left + dx + width + 12 > element.x &&
      top + dy < element.y + element.height + 12 && top + dy + height + 12 > element.y,
    ),
  ) ?? [0, 0];

  const [shape, label] = convertToExcalidrawElements([{
    type: component.actor ? 'ellipse' : 'rectangle',
    x: left + dx, y: top + dy, width, height,
    strokeColor: component.color,
    backgroundColor: component.boundary ? 'transparent' : component.fill,
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: component.boundary ? 'dashed' : 'solid',
    roughness: 0,
    label: { text: component.name, fontSize: 18, verticalAlign: component.boundary ? 'top' : 'middle' },
  }]);
  api.setActiveTool({ type: 'selection' });
  api.updateScene({
    elements: [...all, shape, label],
    appState: { selectedElementIds: { [shape.id]: true } },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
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

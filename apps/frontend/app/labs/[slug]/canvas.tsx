'use client';

import { CaptureUpdateAction, convertToExcalidrawElements, Excalidraw, exportToBlob, MainMenu, serializeAsJSON, viewportCoordsToSceneCoords } from '@excalidraw/excalidraw';
import type { BinaryFileData, ExcalidrawImperativeAPI, ExcalidrawProps } from '@excalidraw/excalidraw/types';
import { CircleHelp, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, Modal } from '../../../components';
import type { ArchitectureComponent } from './components';
import type { Scene } from '../../../draft';
import { useTheme } from '../../theme-toggle';
import { CanvasHelp } from './canvas-help';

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

async function iconFile(component: ArchitectureComponent, id: BinaryFileData['id']): Promise<BinaryFileData> {
  const image = new Image();
  image.src = component.icon;
  await image.decode();
  const bitmap = document.createElement('canvas');
  bitmap.width = bitmap.height = 144;
  const context = bitmap.getContext('2d');
  if (!context) throw new Error('Could not render this icon.');
  context.drawImage(image, 0, 0, 144, 144);
  return { id, dataURL: bitmap.toDataURL('image/png') as BinaryFileData['dataURL'], mimeType: 'image/png', created: Date.now() };
}

export async function insertComponent(api: ExcalidrawImperativeAPI, component: ArchitectureComponent) {
  const iconId = ('devlabs-icon-v1-' + component.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) as BinaryFileData['id'];
  if (!component.boundary && !api.getFiles()[iconId]) api.addFiles([await iconFile(component, iconId)]);
  const state = api.getAppState();
  const center = viewportCoordsToSceneCoords({
    clientX: state.offsetLeft + state.width / 2,
    clientY: state.offsetTop + state.height / 2,
  }, state);
  const all = api.getSceneElementsIncludingDeleted();
  const width = component.boundary ? 300 : Math.max(128, component.name.length * 8 + 16);
  const height = component.boundary ? 170 : 82;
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
    (element.type === 'rectangle' || element.type === 'ellipse' || element.type === 'diamond' || element.type === 'image' || element.type === 'text') &&
    element.strokeStyle !== 'dashed');
  const [dx, dy] = positions.find(([dx, dy]) =>
    Math.abs(dx) <= roomX && Math.abs(dy) <= roomY && !obstacles.some(element =>
      left + dx < element.x + element.width + 12 && left + dx + width + 12 > element.x &&
      top + dy < element.y + element.height + 12 && top + dy + height + 12 > element.y,
    ),
  ) ?? [0, 0];

  const x = left + dx;
  const y = top + dy;
  const groupIds = [crypto.randomUUID()];
  const iconSize = 48;
  const [shape, label] = component.boundary
    ? convertToExcalidrawElements([{
      type: 'rectangle', x, y, width, height,
      strokeColor: component.color, backgroundColor: 'transparent', strokeWidth: 2,
      strokeStyle: 'dashed', roughness: 0,
      label: { text: component.name, fontSize: 18, verticalAlign: 'top' },
    }])
    : convertToExcalidrawElements([
      { type: 'image', x: x + (width - iconSize) / 2, y, width: iconSize, height: iconSize,
        fileId: iconId, status: 'saved', scale: [1, 1], groupIds },
      { type: 'text', x, y: y + iconSize + 9, text: component.name, fontSize: 16,
        strokeColor: '#1d1c1a', fontFamily: 6, groupIds },
    ]);

  const placedLabel = component.boundary ? label : { ...label, x: x + (width - label.width) / 2 };
  api.setActiveTool({ type: 'selection' });
  api.updateScene({
    elements: [...all, shape, placedLabel],
    appState: { selectedElementIds: component.boundary ? { [shape.id]: true } : { [shape.id]: true, [label.id]: true } },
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
  const theme = useTheme();
  const initial = useRef(scene);
  const last = useRef(signature(scene));
  const api = useRef<ExcalidrawImperativeAPI>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const change: NonNullable<ExcalidrawProps['onChange']> = (elements, appState, files) => {
    // Route built-in shortcuts and command-menu help to the Dev Labs dialog.
    if (appState.openDialog?.name === 'help') {
      api.current?.updateScene({ appState: { openDialog: null }, captureUpdate: CaptureUpdateAction.NEVER });
      setHelpOpen(true);
    }
    const next = { elements, files };
    const fingerprint = signature(next);
    if (fingerprint === last.current) return;
    last.current = fingerprint;
    onChange(next);
  };
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clear = () => {
    api.current?.updateScene({ elements: [], captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    setConfirmingClear(false);
  };
  return <><Excalidraw
    initialData={{ ...initial.current, appState: { gridSize: 20, gridModeEnabled: true, currentItemFontFamily: 6, currentItemRoughness: 0 } }}
    onChange={change}
    excalidrawAPI={instance => { api.current = instance; onReady(instance); }}
    theme={theme}
    UIOptions={{ canvasActions: { export: false, saveAsImage: false, saveToActiveFile: false, loadScene: false, toggleTheme: false, changeViewBackgroundColor: false } }}
  >
    <MainMenu>
      <MainMenu.DefaultItems.SearchMenu />
      <MainMenu.Item icon={<CircleHelp size={16} />} shortcut="?" onSelect={() => setHelpOpen(true)}>Canvas help</MainMenu.Item>
      <MainMenu.Item icon={<Trash2 size={16} />} onSelect={() => setConfirmingClear(true)}>Clear canvas</MainMenu.Item>
    </MainMenu>
  </Excalidraw>
  {helpOpen && <CanvasHelp onClose={() => setHelpOpen(false)} />}
  {confirmingClear && <Modal title="Clear canvas" appearance="danger" width="small" onClose={() => setConfirmingClear(false)}
    actions={<>
      <Button appearance="subtle" onClick={() => setConfirmingClear(false)} autoFocus>Cancel</Button>
      <Button appearance="danger" onClick={clear}>Clear</Button>
    </>}>
    <p>This removes everything from the diagram. You can undo it with Ctrl+Z.</p>
  </Modal>}
  </>;
}

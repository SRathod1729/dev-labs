import { Button, Heading, Modal } from '../../../components';

const shortcuts = [
  {
    title: 'Drawing tools',
    items: [
      ['Select', 'V'],
      ['Pan', 'H'],
      ['Rectangle', 'R'],
      ['Diamond', 'D'],
      ['Ellipse', 'O'],
      ['Arrow', 'A'],
      ['Line', 'L'],
      ['Free draw', 'P'],
      ['Text', 'T'],
    ],
  },
  {
    title: 'Canvas actions',
    items: [
      ['Pan temporarily', 'Space', 'Drag'],
      ['Fit diagram to view', 'Shift', '1'],
      ['Delete selection', 'Delete'],
      ['Undo', 'Ctrl / Cmd', 'Z'],
      ['Redo', 'Ctrl / Cmd', 'Shift', 'Z'],
      ['Copy selection', 'Ctrl / Cmd', 'C'],
      ['Paste', 'Ctrl / Cmd', 'V'],
      ['Find on the canvas', 'Ctrl / Cmd', 'F'],
      ['Open canvas help', '?'],
    ],
  },
];

export function CanvasHelp({ onClose }: { onClose: () => void }) {
  return <Modal title="Canvas help" width="large" onClose={onClose}
    actions={<Button appearance="primary" autoFocus onClick={onClose}>Done</Button>}>
    <div className="canvas-help">
      <p>Use <strong>Components</strong> to add building blocks, or draw your own. Use <strong>Export diagram</strong> to download your work.</p>
      <div className="canvas-help-shortcuts">
        {shortcuts.map(({ title, items }) => <section key={title}>
          <Heading size="small" as="h2">{title}</Heading>
          <dl>
            {items.map(([label, ...keys]) => <div key={label}>
              <dt>{label}</dt>
              <dd>{keys.map(key => <kbd key={key}>{key}</kbd>)}</dd>
            </div>)}
          </dl>
        </section>)}
      </div>
    </div>
  </Modal>;
}

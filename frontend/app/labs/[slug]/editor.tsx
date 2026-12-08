'use client';

import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';

const extensions = [javascript({ typescript: true })];

export default function Editor({ file, value, onChange }: { file: string; value: string; onChange: (value: string) => void }) {
  return <CodeMirror
    aria-label={`Edit ${file}`}
    value={value}
    extensions={extensions}
    height="100%"
    onChange={onChange}
    basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: false }}
  />;
}

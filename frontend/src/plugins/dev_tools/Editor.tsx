import React from 'react';
import Monaco from '@monaco-editor/react';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorLineChange?: (line: number) => void;
}

export function Editor({ value, onChange, onCursorLineChange }: EditorProps) {
  return (
    <Monaco
      height="100%"
      defaultLanguage="json"
      value={value}
      onChange={v => onChange(v || '')}
      onMount={(editor) => {
        editor.onDidChangeCursorPosition(e => {
          if (onCursorLineChange) {
            onCursorLineChange(e.position.lineNumber - 1);
          }
        });
      }}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        wordWrap: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
      }}
    />
  );
}

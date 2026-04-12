// frontend/src/plugins/dashboard/panels/MarkdownPanel.tsx
import React from 'react';
import ReactMarkdown from 'react-markdown';

export function MarkdownPanel({ text }: { text: string }) {
  return (
    <div style={{ padding: 16, overflow: 'auto', height: '100%' }}>
      <ReactMarkdown>{text || '_Empty markdown panel_'}</ReactMarkdown>
    </div>
  );
}

import React from 'react';
import Monaco from '@monaco-editor/react';
import { EuiText, EuiBadge } from '@elastic/eui';

interface ResultsProps {
  status: number | null;
  body: string;
  loading: boolean;
  error: string | null;
}

export function Results({ status, body, loading, error }: ResultsProps) {
  if (loading) {
    return <div style={{ padding: 16 }}><EuiText size="s">Sending request...</EuiText></div>;
  }

  if (error) {
    return <div style={{ padding: 16 }}><EuiText color="danger">{error}</EuiText></div>;
  }

  if (status === null) {
    return (
      <div style={{ padding: 16 }}>
        <EuiText size="s" color="subdued">
          Place your cursor on a request and press <kbd>Ctrl+Enter</kbd> (or <kbd>Cmd+Enter</kbd>) to send.
        </EuiText>
      </div>
    );
  }

  const color = status < 300 ? 'success' : status < 500 ? 'warning' : 'danger';

  let display = body;
  try {
    const parsed = JSON.parse(body);
    display = JSON.stringify(parsed, null, 2);
  } catch {
    // not JSON, leave as-is
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 8, borderBottom: '1px solid #eee' }}>
        <EuiBadge color={color}>HTTP {status}</EuiBadge>
      </div>
      <div style={{ flex: 1 }}>
        <Monaco
          height="100%"
          defaultLanguage="json"
          value={display}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}

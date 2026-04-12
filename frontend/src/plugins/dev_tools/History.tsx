import React from 'react';
import { EuiPanel, EuiText, EuiSpacer, EuiButtonIcon, EuiFlexGroup, EuiFlexItem } from '@elastic/eui';

export interface HistoryEntry {
  id: string;
  method: string;
  path: string;
  body: string;
  timestamp: number;
}

interface HistoryProps {
  entries: HistoryEntry[];
  onReplay: (entry: HistoryEntry) => void;
  onClear: () => void;
}

const methodColors: Record<string, string> = {
  GET: '#4e9f3d',
  POST: '#0077b6',
  PUT: '#ff9800',
  DELETE: '#d32f2f',
  HEAD: '#7b1fa2',
  PATCH: '#ff5722',
};

export function History({ entries, onReplay, onClear }: HistoryProps) {
  return (
    <EuiPanel paddingSize="s" hasBorder style={{ height: '100%', overflow: 'auto' }}>
      <EuiFlexGroup alignItems="center" gutterSize="xs">
        <EuiFlexItem>
          <EuiText size="xs"><strong>History ({entries.length})</strong></EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonIcon iconType="trash" size="xs" onClick={onClear} aria-label="Clear history" />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />
      {entries.length === 0 ? (
        <EuiText size="xs" color="subdued">No history yet</EuiText>
      ) : (
        entries.map(entry => (
          <div
            key={entry.id}
            style={{ padding: 4, cursor: 'pointer', borderBottom: '1px solid #eee' }}
            onClick={() => onReplay(entry)}
          >
            <EuiText size="xs">
              <strong style={{ color: methodColors[entry.method] || '#333' }}>
                {entry.method}
              </strong>{' '}
              {entry.path}
            </EuiText>
          </div>
        ))
      )}
    </EuiPanel>
  );
}

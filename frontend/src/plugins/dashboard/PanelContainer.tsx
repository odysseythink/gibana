// frontend/src/plugins/dashboard/PanelContainer.tsx
import React from 'react';
import { EuiPanel, EuiFlexGroup, EuiFlexItem, EuiText, EuiButtonIcon } from '@elastic/eui';
import { Panel } from './types';
import { MarkdownPanel } from './panels/MarkdownPanel';
import { SavedSearchPanel } from './panels/SavedSearchPanel';
import { VisualizationPanel } from './panels/VisualizationPanel';

interface Props {
  panel: Panel;
  editMode: boolean;
  timeRange?: { from: string; to: string };
  query?: string;
  onRemove?: () => void;
  onEdit?: () => void;
}

export function PanelContainer({ panel, editMode, timeRange, query, onRemove, onEdit }: Props) {
  let body: React.ReactNode = null;
  if (panel.config.type === 'markdown') {
    body = <MarkdownPanel text={panel.config.text} />;
  } else if (panel.config.type === 'saved_search') {
    body = <SavedSearchPanel savedSearchId={panel.config.savedSearchId} timeRange={timeRange} query={query} />;
  } else if (panel.config.type === 'visualization') {
    body = <VisualizationPanel visualizationId={panel.config.visualizationId} timeRange={timeRange} query={query} />;
  }

  return (
    <EuiPanel paddingSize="none" hasBorder style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        className="panel-drag-handle"
        style={{
          padding: '4px 8px',
          borderBottom: '1px solid #d3dae6',
          background: '#fafbfd',
          cursor: editMode ? 'move' : 'default',
        }}
      >
        <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
          <EuiFlexItem>
            <EuiText size="xs"><strong>{panel.title || '(untitled)'}</strong></EuiText>
          </EuiFlexItem>
          {editMode && (
            <>
              <EuiFlexItem grow={false}>
                <EuiButtonIcon
                  iconType="pencil"
                  size="xs"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onEdit && onEdit(); }}
                  aria-label="Edit panel"
                />
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButtonIcon
                  iconType="cross"
                  size="xs"
                  color="danger"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onRemove && onRemove(); }}
                  aria-label="Remove panel"
                />
              </EuiFlexItem>
            </>
          )}
        </EuiFlexGroup>
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>{body}</div>
    </EuiPanel>
  );
}

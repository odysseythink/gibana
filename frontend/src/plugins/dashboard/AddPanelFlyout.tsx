// frontend/src/plugins/dashboard/AddPanelFlyout.tsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiFormRow,
  EuiSelect,
  EuiFieldText,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
} from '@elastic/eui';
import { Panel, PanelType } from './types';
import { listVisualizations } from '../visualize/service';
import { listSavedSearches } from '../discover/service';

interface Props {
  onClose: () => void;
  onAdd: (panel: Panel) => void;
}

export function AddPanelFlyout({ onClose, onAdd }: Props) {
  const [type, setType] = useState<PanelType>('markdown');
  const [title, setTitle] = useState('');
  const [markdownText, setMarkdownText] = useState('# Heading\n\nMarkdown content');
  const [visId, setVisId] = useState<string>('');
  const [ssId, setSsId] = useState<string>('');

  const { data: visualizations = [] } = useQuery({
    queryKey: ['visualizations'],
    queryFn: listVisualizations,
    enabled: type === 'visualization',
  });

  const { data: savedSearches = [] } = useQuery({
    queryKey: ['savedSearches'],
    queryFn: listSavedSearches,
    enabled: type === 'saved_search',
  });

  const handleAdd = () => {
    const id = `panel-${Date.now()}`;
    let panel: Panel;
    if (type === 'markdown') {
      panel = { id, type, title, layout: { x: 0, y: 0, w: 6, h: 4 }, config: { type: 'markdown', text: markdownText } };
    } else if (type === 'saved_search') {
      if (!ssId) return;
      panel = { id, type, title: title || savedSearches.find(s => s.id === ssId)?.title || 'Search', layout: { x: 0, y: 0, w: 12, h: 6 }, config: { type: 'saved_search', savedSearchId: ssId } };
    } else {
      if (!visId) return;
      panel = { id, type, title: title || visualizations.find(v => v.id === visId)?.title || 'Vis', layout: { x: 0, y: 0, w: 6, h: 5 }, config: { type: 'visualization', visualizationId: visId } };
    }
    onAdd(panel);
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>Add panel</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiFormRow label="Panel type">
          <EuiSelect
            options={[
              { value: 'markdown', text: 'Markdown' },
              { value: 'visualization', text: 'Visualization' },
              { value: 'saved_search', text: 'Saved search' },
            ]}
            value={type}
            onChange={e => setType(e.target.value as PanelType)}
          />
        </EuiFormRow>
        <EuiFormRow label="Title">
          <EuiFieldText value={title} onChange={e => setTitle(e.target.value)} />
        </EuiFormRow>
        <EuiSpacer />
        {type === 'markdown' && (
          <EuiFormRow label="Markdown content" fullWidth>
            <EuiTextArea value={markdownText} onChange={e => setMarkdownText(e.target.value)} rows={10} fullWidth />
          </EuiFormRow>
        )}
        {type === 'visualization' && (
          <EuiFormRow label="Visualization">
            <EuiSelect
              options={[{ value: '', text: '-- Select --' }, ...visualizations.map(v => ({ value: v.id!, text: v.title }))]}
              value={visId}
              onChange={e => setVisId(e.target.value)}
            />
          </EuiFormRow>
        )}
        {type === 'saved_search' && (
          <EuiFormRow label="Saved search">
            <EuiSelect
              options={[{ value: '', text: '-- Select --' }, ...savedSearches.map(s => ({ value: s.id!, text: s.title }))]}
              value={ssId}
              onChange={e => setSsId(e.target.value)}
            />
          </EuiFormRow>
        )}
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}><EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty></EuiFlexItem>
          <EuiFlexItem grow={false}><EuiButton fill onClick={handleAdd}>Add panel</EuiButton></EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}

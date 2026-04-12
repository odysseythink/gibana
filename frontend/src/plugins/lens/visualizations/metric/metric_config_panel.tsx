import React from 'react';
import {
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiSpacer,
} from '@elastic/eui';
import type { MetricVisualizationState } from '../../types';

interface MetricConfigPanelProps {
  state: MetricVisualizationState;
  onChange: (state: MetricVisualizationState) => void;
}

const COLOR_MODE_OPTIONS = [
  { value: 'None', text: 'None' },
  { value: 'Labels', text: 'Labels' },
  { value: 'Background', text: 'Background' },
];

export function MetricConfigPanel({ state, onChange }: MetricConfigPanelProps) {
  function handleSubtitleChange(subtitle: string) {
    onChange({ ...state, subtitle: subtitle || undefined });
  }

  function handleColorModeChange(colorMode: string) {
    onChange({ ...state, colorMode: colorMode as 'None' | 'Labels' | 'Background' });
  }

  return (
    <div>
      <EuiFormRow label="Subtitle" fullWidth>
        <EuiFieldText
          placeholder="Optional subtitle"
          value={state.subtitle ?? ''}
          onChange={e => handleSubtitleChange(e.target.value)}
          fullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />

      <EuiFormRow label="Color mode" fullWidth>
        <EuiSelect
          options={COLOR_MODE_OPTIONS}
          value={state.colorMode ?? 'None'}
          onChange={e => handleColorModeChange(e.target.value)}
          fullWidth
        />
      </EuiFormRow>
    </div>
  );
}

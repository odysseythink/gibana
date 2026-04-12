import React from 'react';
import {
  EuiFormRow,
  EuiFieldNumber,
  EuiSpacer,
} from '@elastic/eui';
import type { TagcloudVisualizationState } from '../../types';

interface TagcloudConfigPanelProps {
  state: TagcloudVisualizationState;
  onChange: (state: TagcloudVisualizationState) => void;
}

export function TagcloudConfigPanel({ state, onChange }: TagcloudConfigPanelProps) {
  function handleMinFontSizeChange(value: number) {
    onChange({ ...state, minFontSize: value });
  }

  function handleMaxFontSizeChange(value: number) {
    onChange({ ...state, maxFontSize: value });
  }

  return (
    <div>
      <EuiFormRow label="Min font size" fullWidth>
        <EuiFieldNumber
          value={state.minFontSize ?? 18}
          min={1}
          max={state.maxFontSize ?? 72}
          onChange={e => handleMinFontSizeChange(Number(e.target.value))}
          fullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />

      <EuiFormRow label="Max font size" fullWidth>
        <EuiFieldNumber
          value={state.maxFontSize ?? 72}
          min={state.minFontSize ?? 1}
          max={200}
          onChange={e => handleMaxFontSizeChange(Number(e.target.value))}
          fullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />
    </div>
  );
}

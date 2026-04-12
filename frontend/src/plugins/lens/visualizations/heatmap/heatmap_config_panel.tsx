import React from 'react';
import {
  EuiFormRow,
  EuiSwitch,
  EuiSpacer,
} from '@elastic/eui';
import type { HeatmapVisualizationState } from '../../types';

interface HeatmapConfigPanelProps {
  state: HeatmapVisualizationState;
  onChange: (state: HeatmapVisualizationState) => void;
}

export function HeatmapConfigPanel({ state, onChange }: HeatmapConfigPanelProps) {
  const isCellLabelVisible = state.gridConfig?.isCellLabelVisible ?? false;

  function handleCellLabelToggle(checked: boolean) {
    onChange({
      ...state,
      gridConfig: { isCellLabelVisible: checked },
    });
  }

  return (
    <div>
      <EuiFormRow label="Cell labels" fullWidth>
        <EuiSwitch
          label="Show cell labels"
          checked={isCellLabelVisible}
          onChange={e => handleCellLabelToggle(e.target.checked)}
        />
      </EuiFormRow>

      <EuiSpacer size="m" />
    </div>
  );
}

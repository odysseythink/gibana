import React from 'react';
import {
  EuiButtonGroup,
  EuiFormRow,
  EuiSwitch,
  EuiSpacer,
} from '@elastic/eui';
import type { PieVisualizationState } from '../../types';

interface PieConfigPanelProps {
  state: PieVisualizationState;
  onChange: (state: PieVisualizationState) => void;
}

const SHAPE_OPTIONS = [
  { id: 'pie', label: 'Pie' },
  { id: 'donut', label: 'Donut' },
];

export function PieConfigPanel({ state, onChange }: PieConfigPanelProps) {
  // legend is not part of PieVisualizationState but we track it locally via a hack-free approach
  // The types.ts does not include legend in PieVisualizationState, so we use a local state
  const [showLegend, setShowLegend] = React.useState(true);

  function handleShapeChange(id: string) {
    onChange({ ...state, shape: id as 'pie' | 'donut' });
  }

  return (
    <div>
      <EuiFormRow label="Shape" fullWidth>
        <EuiButtonGroup
          legend="Pie shape"
          options={SHAPE_OPTIONS}
          idSelected={state.shape}
          onChange={handleShapeChange}
          buttonSize="compressed"
          isFullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />

      <EuiFormRow label="Legend" fullWidth>
        <EuiSwitch
          label="Show legend"
          checked={showLegend}
          onChange={e => setShowLegend(e.target.checked)}
        />
      </EuiFormRow>
    </div>
  );
}

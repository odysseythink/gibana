import React from 'react';
import {
  EuiFormRow,
  EuiSelect,
  EuiSpacer,
} from '@elastic/eui';
import type { GaugeVisualizationState } from '../../types';

interface GaugeConfigPanelProps {
  state: GaugeVisualizationState;
  onChange: (state: GaugeVisualizationState) => void;
}

const SHAPE_OPTIONS = [
  { value: 'horizontalBullet', text: 'Horizontal bullet' },
  { value: 'verticalBullet', text: 'Vertical bullet' },
  { value: 'semiCircle', text: 'Semi circle' },
  { value: 'arc', text: 'Arc' },
  { value: 'circle', text: 'Circle' },
];

export function GaugeConfigPanel({ state, onChange }: GaugeConfigPanelProps) {
  function handleShapeChange(shape: string) {
    onChange({
      ...state,
      shape: shape as GaugeVisualizationState['shape'],
    });
  }

  return (
    <div>
      <EuiFormRow label="Shape" fullWidth>
        <EuiSelect
          options={SHAPE_OPTIONS}
          value={state.shape}
          onChange={e => handleShapeChange(e.target.value)}
          fullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />
    </div>
  );
}

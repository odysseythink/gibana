import React from 'react';
import {
  EuiButtonGroup,
  EuiFormRow,
  EuiSwitch,
  EuiSelect,
  EuiSpacer,
} from '@elastic/eui';
import type { XYVisualizationState, XYChartType } from '../../types';

interface XYConfigPanelProps {
  state: XYVisualizationState;
  onChange: (state: XYVisualizationState) => void;
}

const CHART_TYPE_OPTIONS: Array<{ id: XYChartType; label: string }> = [
  { id: 'bar', label: 'Bar' },
  { id: 'bar_horizontal', label: 'Horizontal bar' },
  { id: 'bar_stacked', label: 'Stacked bar' },
  { id: 'bar_percentage_stacked', label: '% bar' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'area_stacked', label: 'Stacked area' },
  { id: 'area_percentage_stacked', label: '% area' },
];

const LEGEND_POSITION_OPTIONS = [
  { value: 'top', text: 'Top' },
  { value: 'right', text: 'Right' },
  { value: 'bottom', text: 'Bottom' },
  { value: 'left', text: 'Left' },
];

export function XYConfigPanel({ state, onChange }: XYConfigPanelProps) {
  const legend = state.legend ?? { isVisible: true, position: 'right' };

  function handleSeriesTypeChange(id: string) {
    const newType = id as XYChartType;
    onChange({
      ...state,
      preferredSeriesType: newType,
      layers: state.layers.map(layer => ({ ...layer, seriesType: newType })),
    });
  }

  function handleLegendVisibilityChange(checked: boolean) {
    onChange({ ...state, legend: { ...legend, isVisible: checked } });
  }

  function handleLegendPositionChange(position: string) {
    onChange({
      ...state,
      legend: {
        ...legend,
        position: position as 'top' | 'right' | 'bottom' | 'left',
      },
    });
  }

  function handleValueLabelsChange(checked: boolean) {
    onChange({ ...state, valueLabels: checked ? 'show' : 'hide' });
  }

  return (
    <div>
      <EuiFormRow label="Chart type" fullWidth>
        <EuiButtonGroup
          legend="Chart type"
          options={CHART_TYPE_OPTIONS.map(o => ({ id: o.id, label: o.label }))}
          idSelected={state.preferredSeriesType}
          onChange={handleSeriesTypeChange}
          buttonSize="compressed"
          isFullWidth
        />
      </EuiFormRow>

      <EuiSpacer size="m" />

      <EuiFormRow label="Legend" fullWidth>
        <EuiSwitch
          label="Show legend"
          checked={legend.isVisible}
          onChange={e => handleLegendVisibilityChange(e.target.checked)}
        />
      </EuiFormRow>

      {legend.isVisible && (
        <EuiFormRow label="Legend position" fullWidth>
          <EuiSelect
            options={LEGEND_POSITION_OPTIONS}
            value={legend.position}
            onChange={e => handleLegendPositionChange(e.target.value)}
          />
        </EuiFormRow>
      )}

      <EuiSpacer size="m" />

      <EuiFormRow label="Values" fullWidth>
        <EuiSwitch
          label="Show value labels"
          checked={state.valueLabels === 'show'}
          onChange={e => handleValueLabelsChange(e.target.checked)}
        />
      </EuiFormRow>
    </div>
  );
}

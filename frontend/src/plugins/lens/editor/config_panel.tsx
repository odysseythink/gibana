import React from 'react';
import {
  EuiPanel,
  EuiTitle,
  EuiSpacer,
  EuiButton,
  EuiText,
  EuiHorizontalRule,
} from '@elastic/eui';
import type { LensState, VisualizationState } from '../types';
import {
  XYConfigPanel,
  PieConfigPanel,
  MetricConfigPanel,
  GaugeConfigPanel,
  HeatmapConfigPanel,
  TagcloudConfigPanel,
} from '../visualizations';

interface ConfigPanelProps {
  state: LensState;
  onVisualizationChange: (vizState: VisualizationState) => void;
  onAddLayer?: () => void;
}

export function ConfigPanel({ state, onVisualizationChange, onAddLayer }: ConfigPanelProps) {
  const { visualizationState } = state;

  function renderVizConfigPanel() {
    switch (visualizationState.type) {
      case 'lnsXY':
        return (
          <XYConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsPie':
        return (
          <PieConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsMetric':
        return (
          <MetricConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsGauge':
        return (
          <GaugeConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsHeatmap':
        return (
          <HeatmapConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsTagcloud':
        return (
          <TagcloudConfigPanel
            state={visualizationState}
            onChange={onVisualizationChange}
          />
        );
      case 'lnsDatatable':
        return (
          <EuiText size="s" color="subdued">
            <p>No additional configuration for data table.</p>
          </EuiText>
        );
      default:
        return (
          <EuiText size="s" color="subdued">
            <p>No configuration available for this visualization type.</p>
          </EuiText>
        );
    }
  }

  return (
    <EuiPanel paddingSize="m" style={{ height: '100%', overflowY: 'auto' }}>
      <EuiTitle size="xs">
        <h3>Visualization settings</h3>
      </EuiTitle>
      <EuiSpacer size="m" />

      {renderVizConfigPanel()}

      {visualizationState.type === 'lnsXY' && onAddLayer && (
        <>
          <EuiHorizontalRule margin="m" />
          <EuiButton
            size="s"
            iconType="plusInCircle"
            onClick={onAddLayer}
            fullWidth
            data-test-subj="lnsAddLayerButton"
          >
            Add layer
          </EuiButton>
        </>
      )}
    </EuiPanel>
  );
}

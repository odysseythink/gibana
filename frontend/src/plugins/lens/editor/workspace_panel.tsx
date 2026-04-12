import React from 'react';
import {
  EuiPanel,
  EuiEmptyPrompt,
  EuiLoadingChart,
  EuiText,
  EuiCodeBlock,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
} from '@elastic/eui';
import type { LensState } from '../types';
import { visualizationTypes } from '../visualizations';

interface WorkspacePanelProps {
  state: LensState;
  isLoading?: boolean;
}

export function WorkspacePanel({ state, isLoading = false }: WorkspacePanelProps) {
  const { datasourceState, visualizationState } = state;

  const activeViz = visualizationTypes.find((v) => v.id === visualizationState.type);
  const expression = activeViz?.toExpression(visualizationState as any, datasourceState) ?? null;
  const hasData =
    datasourceState.layers.length > 0 &&
    datasourceState.layers.some((l) => l.columns.length > 0);

  if (isLoading) {
    return (
      <EuiPanel
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        paddingSize="l"
      >
        <EuiLoadingChart size="xl" />
      </EuiPanel>
    );
  }

  if (!hasData) {
    return (
      <EuiPanel
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        paddingSize="l"
      >
        <EuiEmptyPrompt
          icon={<EuiIcon type="visBarVertical" size="xxl" color="subdued" />}
          title={<h2>Drop fields here to start</h2>}
          body={
            <EuiText size="s" color="subdued">
              <p>
                Select fields from the left panel to configure your visualization, or drag them into
                the configuration area.
              </p>
            </EuiText>
          }
        />
      </EuiPanel>
    );
  }

  return (
    <EuiPanel style={{ height: '100%', overflowY: 'auto' }} paddingSize="m">
      <EuiFlexGroup direction="column" gutterSize="m">
        <EuiFlexItem grow={false}>
          <EuiText size="s" color="subdued">
            <strong>Expression preview</strong>
          </EuiText>
        </EuiFlexItem>
        {expression ? (
          <EuiFlexItem>
            <EuiCodeBlock language="text" isCopyable paddingSize="m" fontSize="s">
              {expression}
            </EuiCodeBlock>
          </EuiFlexItem>
        ) : (
          <EuiFlexItem>
            <EuiText size="s" color="subdued">
              <p>No expression available for the current configuration.</p>
            </EuiText>
          </EuiFlexItem>
        )}
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <p>
              Chart rendering via the expressions pipeline is coming soon. The expression above
              shows the pipeline that will be executed.
            </p>
          </EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPanel>
  );
}

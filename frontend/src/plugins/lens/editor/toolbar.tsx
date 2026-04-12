import React, { useState } from 'react';
import {
  EuiFlexGroup,
  EuiFlexItem,
  EuiButton,
  EuiFieldText,
  EuiButtonGroup,
  EuiSpacer,
} from '@elastic/eui';
import { visualizationTypes } from '../visualizations';
import type { VisualizationType } from '../types';

interface ToolbarProps {
  title: string;
  activeVizType: VisualizationType;
  onTitleChange: (title: string) => void;
  onVizTypeChange: (vizType: VisualizationType) => void;
  onSave: () => void;
}

export function Toolbar({
  title,
  activeVizType,
  onTitleChange,
  onVizTypeChange,
  onSave,
}: ToolbarProps) {
  const vizTypeOptions = visualizationTypes.map((viz) => ({
    id: viz.id,
    label: viz.label,
    iconType: viz.icon,
  }));

  return (
    <EuiFlexGroup alignItems="center" gutterSize="m" responsive={false}>
      <EuiFlexItem grow={false} style={{ minWidth: 220 }}>
        <EuiFieldText
          placeholder="New visualization"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Visualization title"
          compressed
        />
      </EuiFlexItem>

      <EuiFlexItem>
        <EuiButtonGroup
          legend="Visualization type"
          options={vizTypeOptions}
          idSelected={activeVizType}
          onChange={(id) => onVizTypeChange(id as VisualizationType)}
          buttonSize="compressed"
          isIconOnly
        />
      </EuiFlexItem>

      <EuiFlexItem grow={false}>
        <EuiButton
          fill
          size="s"
          iconType="save"
          onClick={onSave}
          data-test-subj="lnsSaveButton"
        >
          Save
        </EuiButton>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
}

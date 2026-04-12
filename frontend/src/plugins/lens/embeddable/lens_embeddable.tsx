import React, { useState, useEffect } from 'react';
import { EuiLoadingChart, EuiEmptyPrompt } from '@elastic/eui';
import type { LensAttributes } from '../types';
import { visualizationTypes } from '../visualizations';

interface LensEmbeddableProps {
  attributes: LensAttributes;
  timeRange?: { from: string; to: string };
  filters?: any[];
  onBrushEnd?: (range: { from: string; to: string }) => void;
}

export function LensEmbeddable({ attributes, timeRange, filters }: LensEmbeddableProps) {
  const [loading, setLoading] = useState(true);
  const [expression, setExpression] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);

    const viz = visualizationTypes.find(v => v.id === attributes.visualizationType);
    if (!viz) {
      setLoading(false);
      setExpression(null);
      return;
    }

    const expr = viz.toExpression(
      attributes.state.visualizationState as any,
      attributes.state.datasourceState
    );

    setExpression(expr);
    setLoading(false);
  }, [attributes]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <EuiLoadingChart size="xl" />
      </div>
    );
  }

  if (!expression) {
    return (
      <EuiEmptyPrompt
        iconType="visualizeApp"
        title={<h3>No visualization</h3>}
        body={<p>This visualization could not be rendered.</p>}
      />
    );
  }

  return (
    <div style={{ padding: '16px', height: '100%', overflow: 'auto' }}>
      <pre style={{ fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
        {expression}
      </pre>
    </div>
  );
}

// frontend/src/plugins/visualize/charts/MetricCard.tsx
import React from 'react';
import { EuiText } from '@elastic/eui';
import { VisDataRow } from '../../shared/agg';

export function MetricCard({ rows, label }: { rows: VisDataRow[]; label?: string }) {
  const value = rows[0]?.value ?? 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <EuiText size="xs" color="subdued">{label || 'Metric'}</EuiText>
      <div style={{ fontSize: 48, fontWeight: 700, color: '#006BB8' }}>
        {value.toLocaleString()}
      </div>
    </div>
  );
}

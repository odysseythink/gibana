// frontend/src/plugins/visualize/VisRenderer.tsx
import React from 'react';
import { EuiLoadingSpinner, EuiCallOut } from '@elastic/eui';
import { BarChart } from './charts/BarChart';
import { LineChart } from './charts/LineChart';
import { AreaChart } from './charts/AreaChart';
import { PieChart } from './charts/PieChart';
import { MetricCard } from './charts/MetricCard';
import { TableChart } from './charts/TableChart';
import { MapChart, MapPoint } from './charts/MapChart';
import { ChartType } from './types';
import { VisDataRow } from '../shared/agg';

interface Props {
  type: ChartType;
  rows: VisDataRow[];
  points?: MapPoint[];
  loading?: boolean;
  error?: string | null;
  xLabel?: string;
  yLabel?: string;
  isTime?: boolean;
}

export function VisRenderer({ type, rows, points, loading, error, xLabel, yLabel, isTime }: Props) {
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><EuiLoadingSpinner size="xl" /></div>;
  if (error) return <EuiCallOut color="danger" title="Chart error" iconType="alert"><p>{error}</p></EuiCallOut>;

  // Map renders even with 0 rows — it shows an empty basemap or no-data message internally
  if (type === 'map') {
    return <MapChart points={points || []} />;
  }

  if (rows.length === 0 && type !== 'metric') return <div style={{ padding: 16, textAlign: 'center' }}>No data</div>;

  switch (type) {
    case 'bar':    return <BarChart rows={rows} xLabel={xLabel} yLabel={yLabel} isTime={isTime} />;
    case 'line':   return <LineChart rows={rows} xLabel={xLabel} yLabel={yLabel} isTime={isTime} />;
    case 'area':   return <AreaChart rows={rows} xLabel={xLabel} yLabel={yLabel} isTime={isTime} />;
    case 'pie':    return <PieChart rows={rows} />;
    case 'metric': return <MetricCard rows={rows} label={yLabel} />;
    case 'table':  return <TableChart rows={rows} xLabel={xLabel} yLabel={yLabel} />;
    default:       return <div>Unknown chart type: {type}</div>;
  }
}

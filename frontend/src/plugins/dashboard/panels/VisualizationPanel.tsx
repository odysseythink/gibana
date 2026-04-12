// frontend/src/plugins/dashboard/panels/VisualizationPanel.tsx
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EuiLoadingSpinner, EuiCallOut } from '@elastic/eui';
import { getVisualization } from '../../visualize/service';
import { VisRenderer } from '../../visualize/VisRenderer';
import { useVisData, useFieldsForVis } from '../../visualize/useVisData';
import { listDataViews } from '../../data_views/service';
import { VisQuery } from '../../shared/agg';

interface Props {
  visualizationId: string;
  timeRange?: { from: string; to: string };
  query?: string;
}

export function VisualizationPanel({ visualizationId, timeRange, query: dashQuery }: Props) {
  const { data: vis, isLoading, error } = useQuery({
    queryKey: ['visualization', visualizationId],
    queryFn: () => getVisualization(visualizationId),
  });

  const { data: dataViews = [] } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  const selectedView = dataViews.find(dv => dv.id === vis?.dataViewId);
  const indexPattern = selectedView?.title || '';
  const timeField = selectedView?.timeFieldName || null;
  const { data: fields = [] } = useFieldsForVis(indexPattern);

  const query: VisQuery | null = useMemo(() => {
    if (!vis || !indexPattern) return null;
    return {
      index: indexPattern,
      query: dashQuery || vis.query,
      searchableFields: fields.filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name),
      timeField: timeField || undefined,
      timeRange,
      bucket: vis.bucket,
      metric: vis.metric,
    };
  }, [vis, indexPattern, dashQuery, timeRange, fields, timeField]);

  const { data: visData, isLoading: dataLoading, error: dataError } = useVisData(query);

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><EuiLoadingSpinner size="l" /></div>;
  if (error) return <EuiCallOut color="danger" title="Visualization not found" size="s"><p>{(error as Error).message}</p></EuiCallOut>;
  if (!vis) return null;

  return (
    <VisRenderer
      type={vis.type}
      rows={visData?.rows || []}
      loading={dataLoading}
      error={dataError ? (dataError as Error).message : null}
      xLabel={vis.bucket?.field}
      yLabel={vis.metric.type === 'count' ? 'Count' : vis.metric.type}
      isTime={vis.bucket?.type === 'date_histogram'}
    />
  );
}

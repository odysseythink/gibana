// frontend/src/plugins/visualize/VisBuilderPage.tsx
import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiTitle,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiFieldNumber,
  EuiButton,
  EuiButtonEmpty,
  EuiSpacer,
} from '@elastic/eui';
import { getVisualization, saveVisualization } from './service';
import { Visualization, ChartType } from './types';
import { VisRenderer } from './VisRenderer';
import { useVisData, useFieldsForVis, useMapData, MapQuery } from './useVisData';
import { listDataViews } from '../data_views/service';
import { VisQuery, BucketAggType, MetricAggType } from '../shared/agg';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const CHART_TYPES: Array<{ value: ChartType; text: string; icon: string }> = [
  { value: 'bar', text: 'Bar', icon: 'visBarVertical' },
  { value: 'line', text: 'Line', icon: 'visLine' },
  { value: 'area', text: 'Area', icon: 'visArea' },
  { value: 'pie', text: 'Pie', icon: 'visPie' },
  { value: 'metric', text: 'Metric', icon: 'visMetric' },
  { value: 'table', text: 'Table', icon: 'visTable' },
  { value: 'map', text: 'Map', icon: 'visMapCoordinate' },
];

export default function VisBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [vis, setVis] = useState<Visualization>({
    title: '',
    type: 'bar',
    dataViewId: '',
    metric: { type: 'count' },
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Visualize', href: '/app/visualize' },
      { text: isNew ? 'Create' : 'Edit' },
    ]);
  }, [setBreadcrumbs, isNew]);

  // Load existing
  const { data: existing } = useQuery({
    queryKey: ['vis', id],
    queryFn: () => getVisualization(id!),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) setVis(existing);
  }, [existing]);

  const { data: dataViews = [] } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  // Auto-pick first data view
  useEffect(() => {
    if (!vis.dataViewId && dataViews.length > 0) {
      setVis(v => ({ ...v, dataViewId: dataViews[0].id! }));
    }
  }, [dataViews, vis.dataViewId]);

  const selectedView = dataViews.find(dv => dv.id === vis.dataViewId);
  const indexPattern = selectedView?.title || '';
  const timeField = selectedView?.timeFieldName || null;

  const { data: fields = [] } = useFieldsForVis(indexPattern);

  const query: VisQuery | null = useMemo(() => {
    if (!indexPattern) return null;
    return {
      index: indexPattern,
      query: vis.query,
      searchableFields: fields.filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name),
      timeField: timeField || undefined,
      bucket: vis.bucket,
      metric: vis.metric,
    };
  }, [indexPattern, vis, timeField, fields]);

  const { data: visData, isLoading, error } = useVisData(query);

  const mapQuery: MapQuery | null = useMemo(() => {
    if (vis.type !== 'map' || !indexPattern || !vis.geo?.geoField) return null;
    return {
      index: indexPattern,
      geoField: vis.geo.geoField,
      query: vis.query,
      searchableFields: fields.filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name),
      limit: vis.geo.limit || 500,
    };
  }, [vis.type, indexPattern, vis.geo, vis.query, fields]);

  const { data: mapData, isLoading: mapLoading, error: mapError } = useMapData(mapQuery);

  const saveMutation = useMutation({
    mutationFn: saveVisualization,
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['visualizations'] });
      toasts.addSuccess('Visualization saved');
      navigate(`/app/visualize/edit/${saved.id}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSave = () => {
    if (!vis.title.trim()) {
      toasts.addWarning('Title is required');
      return;
    }
    saveMutation.mutate(vis);
  };

  const numericFields = fields.filter(f => ['long', 'integer', 'double', 'float'].includes(f.type));
  const bucketFields = fields.filter(f => ['date', 'keyword', 'text', 'long', 'integer'].includes(f.type));
  const geoFields = fields.filter(f => f.type === 'geo_point');

  const needsBucket = vis.type !== 'metric';

  return (
    <EuiPageTemplate.Section paddingSize="s">
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiFieldText
            placeholder="Visualization title"
            value={vis.title}
            onChange={e => setVis(v => ({ ...v, title: e.target.value }))}
            fullWidth
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiButtonEmpty onClick={() => navigate('/app/visualize')}>Cancel</EuiButtonEmpty>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton fill onClick={handleSave} isLoading={saveMutation.isPending}>Save</EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />

      <EuiFlexGroup gutterSize="s" style={{ height: 'calc(100vh - 180px)' }}>
        <EuiFlexItem grow={false} style={{ width: 320 }}>
          <EuiPanel paddingSize="m" hasBorder style={{ overflowY: 'auto' }}>
            <EuiTitle size="xs"><h3>Chart</h3></EuiTitle>
            <EuiSpacer size="s" />
            <EuiFormRow label="Type">
              <EuiSelect
                options={CHART_TYPES.map(c => ({ value: c.value, text: c.text }))}
                value={vis.type}
                onChange={e => {
                  const newType = e.target.value as ChartType;
                  setVis(v => ({
                    ...v,
                    type: newType,
                    bucket: newType === 'metric' || newType === 'map' ? undefined : v.bucket,
                  }));
                }}
              />
            </EuiFormRow>
            <EuiFormRow label="Data view">
              <EuiSelect
                options={dataViews.map(dv => ({ value: dv.id!, text: dv.name || dv.title }))}
                value={vis.dataViewId}
                onChange={e => setVis(v => ({ ...v, dataViewId: e.target.value }))}
              />
            </EuiFormRow>
            <EuiFormRow label="Query (optional)">
              <EuiFieldText
                placeholder='e.g. "error"'
                value={vis.query || ''}
                onChange={e => setVis(v => ({ ...v, query: e.target.value }))}
              />
            </EuiFormRow>

            {vis.type !== 'map' && (
              <>
                <EuiSpacer />
                <EuiTitle size="xs"><h3>Metric (Y axis)</h3></EuiTitle>
                <EuiSpacer size="s" />
                <EuiFormRow label="Aggregation">
                  <EuiSelect
                    options={[
                      { value: 'count', text: 'Count' },
                      { value: 'sum', text: 'Sum' },
                      { value: 'avg', text: 'Average' },
                      { value: 'max', text: 'Max' },
                      { value: 'min', text: 'Min' },
                      { value: 'cardinality', text: 'Unique count' },
                    ]}
                    value={vis.metric.type}
                    onChange={e => setVis(v => ({ ...v, metric: { ...v.metric, type: e.target.value as MetricAggType } }))}
                  />
                </EuiFormRow>
                {vis.metric.type !== 'count' && (
                  <EuiFormRow label="Field">
                    <EuiSelect
                      options={[
                        { value: '', text: '-- Select field --' },
                        ...(vis.metric.type === 'cardinality' ? fields : numericFields).map(f => ({ value: f.name, text: f.name })),
                      ]}
                      value={vis.metric.field || ''}
                      onChange={e => setVis(v => ({ ...v, metric: { ...v.metric, field: e.target.value || undefined } }))}
                    />
                  </EuiFormRow>
                )}
              </>
            )}

            {needsBucket && vis.type !== 'map' && (
              <>
                <EuiSpacer />
                <EuiTitle size="xs"><h3>Bucket (X axis)</h3></EuiTitle>
                <EuiSpacer size="s" />
                <EuiFormRow label="Aggregation">
                  <EuiSelect
                    options={[
                      { value: '', text: '-- No bucket --' },
                      { value: 'date_histogram', text: 'Date histogram' },
                      { value: 'terms', text: 'Terms (top values)' },
                      { value: 'histogram', text: 'Histogram (numeric)' },
                    ]}
                    value={vis.bucket?.type || ''}
                    onChange={e => {
                      const t = e.target.value as BucketAggType | '';
                      if (!t) { setVis(v => ({ ...v, bucket: undefined })); return; }
                      setVis(v => ({ ...v, bucket: { type: t, field: v.bucket?.field || '' } }));
                    }}
                  />
                </EuiFormRow>
                {vis.bucket && (
                  <>
                    <EuiFormRow label="Field">
                      <EuiSelect
                        options={[
                          { value: '', text: '-- Select field --' },
                          ...bucketFields.map(f => ({ value: f.name, text: `${f.name} (${f.type})` })),
                        ]}
                        value={vis.bucket.field}
                        onChange={e => setVis(v => ({ ...v, bucket: { ...v.bucket!, field: e.target.value } }))}
                      />
                    </EuiFormRow>
                    {vis.bucket.type === 'date_histogram' && (
                      <EuiFormRow label="Interval" helpText="e.g. 1h, 1d, 30m">
                        <EuiFieldText
                          value={vis.bucket.interval || '1h'}
                          onChange={e => setVis(v => ({ ...v, bucket: { ...v.bucket!, interval: e.target.value } }))}
                        />
                      </EuiFormRow>
                    )}
                    {vis.bucket.type === 'terms' && (
                      <EuiFormRow label="Size">
                        <EuiFieldNumber
                          value={vis.bucket.size || 10}
                          onChange={e => setVis(v => ({ ...v, bucket: { ...v.bucket!, size: Number(e.target.value) || 10 } }))}
                          min={1}
                          max={100}
                        />
                      </EuiFormRow>
                    )}
                    {vis.bucket.type === 'histogram' && (
                      <EuiFormRow label="Interval (numeric)">
                        <EuiFieldText
                          value={vis.bucket.interval || '10'}
                          onChange={e => setVis(v => ({ ...v, bucket: { ...v.bucket!, interval: e.target.value } }))}
                        />
                      </EuiFormRow>
                    )}
                  </>
                )}
              </>
            )}

            {vis.type === 'map' && (
              <>
                <EuiSpacer />
                <EuiTitle size="xs"><h3>Geo field</h3></EuiTitle>
                <EuiSpacer size="s" />
                <EuiFormRow label="Geo point field" helpText="Must be a field of type geo_point">
                  <EuiSelect
                    options={[
                      { value: '', text: geoFields.length === 0 ? '-- No geo_point fields found --' : '-- Select --' },
                      ...geoFields.map(f => ({ value: f.name, text: f.name })),
                    ]}
                    value={vis.geo?.geoField || ''}
                    onChange={e => setVis(v => ({ ...v, geo: { ...v.geo, geoField: e.target.value } }))}
                  />
                </EuiFormRow>
                <EuiFormRow label="Max points">
                  <EuiFieldNumber
                    value={vis.geo?.limit || 500}
                    onChange={e => setVis(v => ({ ...v, geo: { ...v.geo, geoField: v.geo?.geoField || '', limit: Number(e.target.value) || 500 } }))}
                    min={10}
                    max={5000}
                  />
                </EuiFormRow>
              </>
            )}
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel paddingSize="m" hasBorder style={{ height: '100%' }}>
            <VisRenderer
              type={vis.type}
              rows={visData?.rows || []}
              points={mapData?.points}
              loading={vis.type === 'map' ? mapLoading : isLoading}
              error={vis.type === 'map' ? (mapError ? (mapError as Error).message : null) : (error ? (error as Error).message : null)}
              xLabel={vis.bucket?.field}
              yLabel={vis.metric.type === 'count' ? 'Count' : `${vis.metric.type} ${vis.metric.field || ''}`}
              isTime={vis.bucket?.type === 'date_histogram'}
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

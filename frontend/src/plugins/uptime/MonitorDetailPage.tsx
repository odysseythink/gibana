// frontend/src/plugins/uptime/MonitorDetailPage.tsx
import React, { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiPanel,
  EuiStat,
  EuiHealth,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiBadge,
} from '@elastic/eui';
import { Chart, LineSeries, Axis, Position, ScaleType, Settings } from '@elastic/charts';
import { getMonitor, recentResults, CheckResult } from './service';
import { useChrome } from '../../services/chrome';

const ONE_HOUR_MS = 60 * 60 * 1000;

export default function MonitorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  const { data: monitor, isLoading: loadingMonitor, error } = useQuery({
    queryKey: ['monitor', id],
    queryFn: () => getMonitor(id!),
    refetchInterval: 15000,
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'Uptime', href: '/app/observability/uptime' },
      { text: monitor?.name || '(loading)' },
    ]);
  }, [setBreadcrumbs, monitor?.name]);

  const sinceMs = useMemo(() => Date.now() - 6 * ONE_HOUR_MS, []);

  const { data: results = [], isLoading: loadingResults } = useQuery({
    queryKey: ['monitor-results', id],
    queryFn: () => recentResults(id!, sinceMs),
    enabled: !!id,
    refetchInterval: 15000,
  });

  if (loadingMonitor) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (error || !monitor) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut color="danger" iconType="alert" title="Monitor not found">
          <p>{error ? (error as Error).message : 'Unknown error'}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  // Sort ascending for the chart
  const sorted = [...results].sort((a, b) => a.epoch_ms - b.epoch_ms);
  const chartData = sorted.map(r => ({ x: r.epoch_ms, y: r.latency_ms }));
  const avgLatency = sorted.length > 0 ? Math.round(sorted.reduce((s, r) => s + r.latency_ms, 0) / sorted.length) : 0;
  const upCount = sorted.filter(r => r.status === 'up').length;
  const downCount = sorted.filter(r => r.status === 'down').length;
  const uptimePct = sorted.length > 0 ? ((upCount / sorted.length) * 100).toFixed(1) : '-';

  const resultColumns = [
    {
      field: '@timestamp',
      name: 'Time',
      render: (t: string) => new Date(t).toLocaleString(),
      width: '200px',
    },
    {
      field: 'status',
      name: 'Status',
      render: (s: string) => <EuiHealth color={s === 'up' ? 'success' : 'danger'}>{s}</EuiHealth>,
      width: '100px',
    },
    {
      field: 'latency_ms',
      name: 'Latency',
      render: (n: number) => `${n}ms`,
      width: '100px',
    },
    {
      field: 'status_code',
      name: 'HTTP',
      render: (n: number) => n ? <EuiBadge color="hollow">{n}</EuiBadge> : '-',
      width: '80px',
    },
    {
      field: 'error',
      name: 'Error',
      render: (e: string) => e || '-',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>{monitor.name}</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton iconType="pencil" onClick={() => navigate(`/app/observability/uptime/edit/${id}`)}>Edit</EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiPanel hasBorder>
        <EuiFlexGroup>
          <EuiFlexItem>
            <EuiStat
              title={<EuiHealth color={monitor.lastStatus === 'up' ? 'success' : monitor.lastStatus === 'down' ? 'danger' : 'subdued'}>{monitor.lastStatus || 'unknown'}</EuiHealth>}
              description="Current status"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat title={`${uptimePct}%`} description="6h uptime" titleSize="m" />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat title={`${avgLatency}ms`} description="Avg latency" titleSize="m" />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat title={String(sorted.length)} description="6h checks" titleSize="m" />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={String(downCount)}
              description="Failures"
              titleSize="m"
              titleColor={downCount > 0 ? 'danger' : 'subdued'}
            />
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
      <EuiSpacer />

      <EuiTitle size="s"><h2>Latency over 6 hours</h2></EuiTitle>
      <EuiSpacer size="s" />
      <EuiPanel hasBorder style={{ height: 250 }}>
        {sorted.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            {loadingResults ? <EuiLoadingSpinner size="l" /> : <span>No check data yet. Wait for the scheduler to run or click "Run now" on the list page.</span>}
          </div>
        ) : (
          <Chart>
            <Settings showLegend={false} />
            <Axis id="bottom" position={Position.Bottom} tickFormat={(t: any) => new Date(t).toLocaleTimeString()} />
            <Axis id="left" position={Position.Left} title="ms" />
            <LineSeries
              id="latency"
              xScaleType={ScaleType.Time}
              yScaleType={ScaleType.Linear}
              xAccessor="x"
              yAccessors={['y']}
              data={chartData}
            />
          </Chart>
        )}
      </EuiPanel>

      <EuiSpacer />
      <EuiTitle size="s"><h2>Recent checks ({results.length})</h2></EuiTitle>
      <EuiSpacer size="s" />
      <EuiBasicTable items={results.slice(0, 50) as CheckResult[]} columns={resultColumns as any} />
    </EuiPageTemplate.Section>
  );
}

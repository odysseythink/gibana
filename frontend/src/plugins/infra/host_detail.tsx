import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiText,
} from '@elastic/eui';
import { Chart, Settings, LineSeries, Axis, ScaleType, Position } from '@elastic/charts';
import { getHostMetrics, MetricPoint } from './service';
import { useChrome } from '../../services/chrome';

function MetricChart({ title, data, color }: { title: string; data: MetricPoint[]; color: string }) {
  const chartData = data.map((p) => ({ x: p.timestamp, y: p.value }));
  return (
    <EuiPanel>
      <EuiText><strong>{title}</strong></EuiText>
      <EuiSpacer size="s" />
      {chartData.length === 0 ? (
        <EuiText color="subdued" size="s">No data</EuiText>
      ) : (
        <Chart size={{ height: 120 }}>
          <Settings showLegend={false} />
          <LineSeries
            id={title}
            name={title}
            data={chartData}
            xAccessor="x"
            yAccessors={['y']}
            xScaleType={ScaleType.Ordinal}
            color={[color]}
          />
          <Axis id="y" position={Position.Left} tickFormat={(v) => `${(v as number).toFixed(0)}%`} />
        </Chart>
      )}
    </EuiPanel>
  );
}

export default function HostDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Infrastructure', href: '/app/metrics' },
      { text: decodeURIComponent(id) },
    ]);
  }, [setBreadcrumbs, id]);

  const { data: metrics, isLoading } = useQuery({
    queryKey: ['infra', 'host-metrics', id],
    queryFn: () => getHostMetrics(id),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>{decodeURIComponent(id)}</h1></EuiTitle>
      <EuiText color="subdued"><p>Host metrics over time</p></EuiText>
      <EuiSpacer />
      <EuiFlexGroup>
        <EuiFlexItem>
          <MetricChart title="CPU %" data={metrics?.cpu ?? []} color="#006BB4" />
        </EuiFlexItem>
        <EuiFlexItem>
          <MetricChart title="Memory %" data={metrics?.memory ?? []} color="#017D73" />
        </EuiFlexItem>
        <EuiFlexItem>
          <MetricChart title="Disk %" data={metrics?.disk ?? []} color="#F5A700" />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

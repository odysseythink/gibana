import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiText,
  EuiStat,
  EuiButton,
  EuiIcon,
  EuiHorizontalRule,
} from '@elastic/eui';
import { listServices } from '../apm/service';
import { listHosts } from '../infra/service';
import { listMonitors } from '../uptime/service';
import { useChrome } from '../../services/chrome';

function SummaryCard({
  title,
  icon,
  value,
  description,
  href,
  color,
}: {
  title: string;
  icon: string;
  value: string | number;
  description: string;
  href: string;
  color: string;
}) {
  const navigate = useNavigate();
  return (
    <EuiPanel paddingSize="m" style={{ cursor: 'pointer' }} onClick={() => navigate(href)}>
      <EuiFlexGroup gutterSize="m" alignItems="center">
        <EuiFlexItem grow={false}>
          <EuiIcon type={icon} size="xl" color={color} />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiText size="s" color="subdued"><strong>{title}</strong></EuiText>
          <EuiTitle size="m"><span>{value}</span></EuiTitle>
          <EuiText size="xs" color="subdued">{description}</EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPanel>
  );
}

export default function ObservabilityOverviewPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Observability' }]);
  }, [setBreadcrumbs]);

  const { data: services = [] } = useQuery({ queryKey: ['apm', 'services'], queryFn: listServices });
  const { data: hosts = [] } = useQuery({ queryKey: ['infra', 'hosts'], queryFn: listHosts });
  const { data: monitors = [] } = useQuery({ queryKey: ['monitors'], queryFn: listMonitors });

  const upMonitors = monitors.filter((m: any) => m.lastStatus === 'up').length;
  const downMonitors = monitors.filter((m: any) => m.lastStatus === 'down').length;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Observability Overview</h1></EuiTitle>
      <EuiText color="subdued"><p>Unified view of APM, Infrastructure, Logs, and Uptime.</p></EuiText>
      <EuiSpacer size="l" />
      <EuiFlexGroup wrap>
        <EuiFlexItem style={{ minWidth: 240 }}>
          <SummaryCard
            title="APM Services"
            icon="apmApp"
            value={services.length}
            description="Instrumented services"
            href="/app/apm"
            color="#006BB4"
          />
        </EuiFlexItem>
        <EuiFlexItem style={{ minWidth: 240 }}>
          <SummaryCard
            title="Infrastructure Hosts"
            icon="monitoringApp"
            value={hosts.length}
            description="Monitored hosts"
            href="/app/metrics"
            color="#017D73"
          />
        </EuiFlexItem>
        <EuiFlexItem style={{ minWidth: 240 }}>
          <SummaryCard
            title="Uptime Monitors"
            icon="uptimeApp"
            value={`${upMonitors} up / ${downMonitors} down`}
            description={`${monitors.length} total monitors`}
            href="/app/observability/uptime"
            color={downMonitors > 0 ? '#BD271E' : '#017D73'}
          />
        </EuiFlexItem>
        <EuiFlexItem style={{ minWidth: 240 }}>
          <SummaryCard
            title="Logs"
            icon="logsApp"
            value="Stream"
            description="View live log stream"
            href="/app/logs"
            color="#F5A700"
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

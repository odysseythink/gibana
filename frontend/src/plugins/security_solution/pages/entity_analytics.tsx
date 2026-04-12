// frontend/src/plugins/security_solution/pages/entity_analytics.tsx
import React, { useEffect } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiStat,
  EuiBasicTable,
  EuiBadge,
  EuiHorizontalRule,
  EuiText,
  EuiIcon,
} from '@elastic/eui';
import { useChrome } from '../../../services/chrome';

interface EntityRisk {
  entity: string;
  entity_type: 'host' | 'user';
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  contributing_alerts: number;
  last_updated: string;
}

const ENTITY_RISKS: EntityRisk[] = [
  { entity: 'jsmith', entity_type: 'user', risk_score: 82, risk_level: 'high', contributing_alerts: 3, last_updated: new Date(Date.now() - 600000).toISOString() },
  { entity: 'workstation-01', entity_type: 'host', risk_score: 75, risk_level: 'high', contributing_alerts: 2, last_updated: new Date(Date.now() - 300000).toISOString() },
  { entity: 'admin', entity_type: 'user', risk_score: 55, risk_level: 'medium', contributing_alerts: 1, last_updated: new Date(Date.now() - 1800000).toISOString() },
  { entity: 'server-db-01', entity_type: 'host', risk_score: 35, risk_level: 'medium', contributing_alerts: 1, last_updated: new Date(Date.now() - 3600000).toISOString() },
  { entity: 'deploy', entity_type: 'user', risk_score: 15, risk_level: 'low', contributing_alerts: 0, last_updated: new Date(Date.now() - 7200000).toISOString() },
];

const RISK_COLOR: Record<string, string> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export default function EntityAnalyticsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Entity Analytics' }]);
  }, [setBreadcrumbs]);

  const columns = [
    {
      field: 'entity',
      name: 'Entity',
      render: (name: string, item: EntityRisk) => (
        <EuiFlexGroup alignItems="center" gutterSize="s">
          <EuiFlexItem grow={false}>
            <EuiIcon type={item.entity_type === 'user' ? 'user' : 'desktop'} />
          </EuiFlexItem>
          <EuiFlexItem>
            <strong>{name}</strong>
          </EuiFlexItem>
        </EuiFlexGroup>
      ),
    },
    {
      field: 'entity_type',
      name: 'Type',
      width: '80px',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
    },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '110px',
      render: (s: number, item: EntityRisk) => (
        <EuiBadge color={RISK_COLOR[item.risk_level]}>{s}</EuiBadge>
      ),
    },
    {
      field: 'risk_level',
      name: 'Risk Level',
      width: '110px',
      render: (l: string) => (
        <EuiBadge color={RISK_COLOR[l]}>{l}</EuiBadge>
      ),
    },
    {
      field: 'contributing_alerts',
      name: 'Alerts',
      width: '80px',
      render: (n: number) =>
        n > 0 ? <EuiBadge color="warning">{n}</EuiBadge> : <span>0</span>,
    },
    {
      field: 'last_updated',
      name: 'Last Updated',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const highRisk = ENTITY_RISKS.filter((e) => e.risk_score > 70).length;
  const totalAlerts = ENTITY_RISKS.reduce((s, e) => s + e.contributing_alerts, 0);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Entity Analytics</h1></EuiTitle>
      <EuiSpacer size="s" />
      <EuiText color="subdued">
        <p>Risk scores are calculated from contributing alerts and behavioral anomalies.</p>
      </EuiText>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={ENTITY_RISKS.length} description="Entities Tracked" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={highRisk}
              description="High Risk Entities"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={ENTITY_RISKS.filter((e) => e.entity_type === 'user').length}
              description="Users Tracked"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={totalAlerts}
              description="Contributing Alerts"
              titleColor="warning"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Entity Risk Scores</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={ENTITY_RISKS} columns={columns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

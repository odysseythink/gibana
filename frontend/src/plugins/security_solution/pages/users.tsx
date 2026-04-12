// frontend/src/plugins/security_solution/pages/users.tsx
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
} from '@elastic/eui';
import { useChrome } from '../../../services/chrome';

interface UserRecord {
  id: string;
  username: string;
  domain: string;
  risk_score: number;
  auth_success: number;
  auth_failure: number;
  last_seen: string;
  anomaly_count: number;
}

const USERS: UserRecord[] = [
  { id: '1', username: 'jsmith', domain: 'corp.example.com', risk_score: 82, auth_success: 12, auth_failure: 5, last_seen: new Date(Date.now() - 120000).toISOString(), anomaly_count: 3 },
  { id: '2', username: 'admin', domain: 'corp.example.com', risk_score: 55, auth_success: 8, auth_failure: 12, last_seen: new Date(Date.now() - 600000).toISOString(), anomaly_count: 1 },
  { id: '3', username: 'deploy', domain: 'corp.example.com', risk_score: 15, auth_success: 45, auth_failure: 0, last_seen: new Date(Date.now() - 300000).toISOString(), anomaly_count: 0 },
  { id: '4', username: 'svc-backup', domain: 'corp.example.com', risk_score: 10, auth_success: 120, auth_failure: 2, last_seen: new Date(Date.now() - 60000).toISOString(), anomaly_count: 0 },
];

export default function UsersPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Users' }]);
  }, [setBreadcrumbs]);

  const columns = [
    {
      field: 'username',
      name: 'Username',
      render: (u: string) => <strong>{u}</strong>,
    },
    { field: 'domain', name: 'Domain' },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '110px',
      render: (s: number) => (
        <EuiBadge color={s > 70 ? 'danger' : s > 40 ? 'warning' : 'success'}>{s}</EuiBadge>
      ),
    },
    { field: 'auth_success', name: 'Auth Success', width: '120px' },
    {
      field: 'auth_failure',
      name: 'Auth Failures',
      width: '120px',
      render: (n: number) => (
        <span style={{ color: n > 3 ? '#bd271e' : 'inherit' }}>{n}</span>
      ),
    },
    {
      field: 'anomaly_count',
      name: 'Anomalies',
      width: '100px',
      render: (n: number) =>
        n > 0 ? <EuiBadge color="warning">{n}</EuiBadge> : <span>0</span>,
    },
    {
      field: 'last_seen',
      name: 'Last Seen',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const highRisk = USERS.filter((u) => u.risk_score > 70).length;
  const totalAnomalies = USERS.reduce((sum, u) => sum + u.anomaly_count, 0);
  const totalFailures = USERS.reduce((sum, u) => sum + u.auth_failure, 0);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>User Analytics</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={USERS.length} description="Total Users" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={highRisk}
              description="High Risk"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={totalFailures}
              description="Auth Failures"
              titleColor="warning"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={totalAnomalies}
              description="Anomalies Detected"
              titleColor="warning"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Users</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={USERS} columns={columns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

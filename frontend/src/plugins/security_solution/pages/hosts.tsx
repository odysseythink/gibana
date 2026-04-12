// frontend/src/plugins/security_solution/pages/hosts.tsx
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
  EuiHealth,
  EuiHorizontalRule,
} from '@elastic/eui';
import { useChrome } from '../../../services/chrome';

interface HostRecord {
  id: string;
  hostname: string;
  os: string;
  os_version: string;
  ip: string;
  risk_score: number;
  last_seen: string;
  status: 'online' | 'offline';
}

interface AuthEvent {
  host: string;
  user: string;
  result: 'success' | 'failure';
  timestamp: string;
}

interface UncommonProcess {
  process: string;
  host: string;
  count: number;
}

const HOSTS: HostRecord[] = [
  { id: '1', hostname: 'workstation-01', os: 'Windows', os_version: '11 22H2', ip: '10.0.1.5', risk_score: 75, last_seen: new Date(Date.now() - 60000).toISOString(), status: 'online' },
  { id: '2', hostname: 'server-web-01', os: 'Ubuntu', os_version: '22.04 LTS', ip: '10.0.1.10', risk_score: 20, last_seen: new Date(Date.now() - 120000).toISOString(), status: 'online' },
  { id: '3', hostname: 'laptop-dev-05', os: 'macOS', os_version: '14.4', ip: '10.0.1.20', risk_score: 10, last_seen: new Date(Date.now() - 3600000).toISOString(), status: 'offline' },
];

const AUTH_EVENTS: AuthEvent[] = [
  { host: 'workstation-01', user: 'jsmith', result: 'success', timestamp: new Date(Date.now() - 500000).toISOString() },
  { host: 'workstation-01', user: 'admin', result: 'failure', timestamp: new Date(Date.now() - 450000).toISOString() },
  { host: 'server-web-01', user: 'deploy', result: 'success', timestamp: new Date(Date.now() - 300000).toISOString() },
  { host: 'workstation-01', user: 'admin', result: 'failure', timestamp: new Date(Date.now() - 200000).toISOString() },
];

const UNCOMMON: UncommonProcess[] = [
  { process: 'mimikatz.exe', host: 'workstation-01', count: 2 },
  { process: 'psexec.exe', host: 'server-web-01', count: 1 },
];

export default function HostsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Hosts' }]);
  }, [setBreadcrumbs]);

  const hostColumns = [
    {
      field: 'hostname',
      name: 'Hostname',
      render: (h: string) => <strong>{h}</strong>,
    },
    { field: 'os', name: 'OS', width: '100px' },
    { field: 'os_version', name: 'Version', width: '130px' },
    { field: 'ip', name: 'IP', width: '120px' },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '110px',
      render: (s: number) => (
        <EuiBadge color={s > 60 ? 'danger' : s > 30 ? 'warning' : 'success'}>{s}</EuiBadge>
      ),
    },
    {
      field: 'status',
      name: 'Status',
      width: '90px',
      render: (s: string) => (
        <EuiHealth color={s === 'online' ? 'success' : 'subdued'}>{s}</EuiHealth>
      ),
    },
    {
      field: 'last_seen',
      name: 'Last Seen',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const authColumns = [
    { field: 'host', name: 'Host', width: '150px' },
    { field: 'user', name: 'User', width: '100px' },
    {
      field: 'result',
      name: 'Result',
      width: '100px',
      render: (r: string) => (
        <EuiBadge color={r === 'success' ? 'success' : 'danger'}>{r}</EuiBadge>
      ),
    },
    {
      field: 'timestamp',
      name: 'Time',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const uncommonColumns = [
    { field: 'process', name: 'Process', render: (p: string) => <strong style={{ color: '#bd271e' }}>{p}</strong> },
    { field: 'host', name: 'Host', width: '150px' },
    { field: 'count', name: 'Occurrences', width: '120px' },
  ];

  const highRiskHosts = HOSTS.filter((h) => h.risk_score > 60).length;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Host Analytics</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={HOSTS.length} description="Total Hosts" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={HOSTS.filter((h) => h.status === 'online').length}
              description="Online"
              titleColor="success"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={highRiskHosts}
              description="High Risk"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={AUTH_EVENTS.filter((e) => e.result === 'failure').length}
              description="Auth Failures"
              titleColor="warning"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Hosts</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={HOSTS} columns={hostColumns as any} />
      </EuiPanel>

      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Authentication Events</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiBasicTable items={AUTH_EVENTS} columns={authColumns as any} />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Uncommon Processes</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiBasicTable items={UNCOMMON} columns={uncommonColumns as any} />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

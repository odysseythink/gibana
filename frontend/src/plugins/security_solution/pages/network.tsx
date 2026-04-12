// frontend/src/plugins/security_solution/pages/network.tsx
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

interface NetworkEvent {
  id: string;
  source_ip: string;
  dest_ip: string;
  dest_port: number;
  protocol: string;
  bytes_sent: number;
  bytes_received: number;
  timestamp: string;
}

interface TopTalker {
  ip: string;
  bytes: number;
  connections: number;
}

// Demo data — real data would come from ES queries
const DEMO_EVENTS: NetworkEvent[] = [
  { id: '1', source_ip: '10.0.1.5', dest_ip: '185.243.96.107', dest_port: 443, protocol: 'TCP', bytes_sent: 24500, bytes_received: 98700, timestamp: new Date(Date.now() - 60000).toISOString() },
  { id: '2', source_ip: '10.0.1.12', dest_ip: '8.8.8.8', dest_port: 53, protocol: 'UDP', bytes_sent: 120, bytes_received: 240, timestamp: new Date(Date.now() - 120000).toISOString() },
  { id: '3', source_ip: '10.0.1.20', dest_ip: '104.18.10.29', dest_port: 80, protocol: 'TCP', bytes_sent: 8900, bytes_received: 45200, timestamp: new Date(Date.now() - 200000).toISOString() },
  { id: '4', source_ip: '10.0.1.5', dest_ip: '203.0.113.50', dest_port: 22, protocol: 'TCP', bytes_sent: 1200, bytes_received: 5600, timestamp: new Date(Date.now() - 300000).toISOString() },
];

const TOP_TALKERS: TopTalker[] = [
  { ip: '10.0.1.5', bytes: 129000, connections: 47 },
  { ip: '10.0.1.20', bytes: 54100, connections: 23 },
  { ip: '10.0.1.12', bytes: 12400, connections: 15 },
];

const DNS_QUERIES = [
  { domain: 'suspicious-c2.example.com', count: 45 },
  { domain: 'updates.microsoft.com', count: 234 },
  { domain: 'api.amazonaws.com', count: 120 },
];

export default function NetworkPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Network' }]);
  }, [setBreadcrumbs]);

  const eventColumns = [
    { field: 'source_ip', name: 'Source IP', width: '140px' },
    { field: 'dest_ip', name: 'Destination IP', width: '140px' },
    {
      field: 'dest_port',
      name: 'Port',
      width: '70px',
      render: (p: number) => <EuiBadge color="hollow">{p}</EuiBadge>,
    },
    {
      field: 'protocol',
      name: 'Protocol',
      width: '90px',
      render: (p: string) => <EuiBadge color="primary">{p}</EuiBadge>,
    },
    {
      field: 'bytes_sent',
      name: 'Bytes Sent',
      width: '110px',
      render: (b: number) => `${(b / 1024).toFixed(1)} KB`,
    },
    {
      field: 'bytes_received',
      name: 'Bytes Recv',
      width: '110px',
      render: (b: number) => `${(b / 1024).toFixed(1)} KB`,
    },
    {
      field: 'timestamp',
      name: 'Time',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const talkerColumns = [
    { field: 'ip', name: 'IP Address' },
    { field: 'bytes', name: 'Total Bytes', render: (b: number) => `${(b / 1024).toFixed(1)} KB` },
    { field: 'connections', name: 'Connections' },
  ];

  const dnsColumns = [
    { field: 'domain', name: 'Domain' },
    { field: 'count', name: 'Query Count', width: '120px' },
  ];

  const totalBytes = DEMO_EVENTS.reduce((sum, e) => sum + e.bytes_sent + e.bytes_received, 0);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Network Analytics</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={DEMO_EVENTS.length} description="Network Events" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={`${(totalBytes / 1024 / 1024).toFixed(1)} MB`}
              description="Total Data Transfer"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={new Set(DEMO_EVENTS.map((e) => e.dest_ip)).size}
              description="Unique Destinations"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={DNS_QUERIES.length}
              description="Unique DNS Queries"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem grow={2}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Network Events</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiBasicTable items={DEMO_EVENTS} columns={eventColumns as any} />
          </EuiPanel>
        </EuiFlexItem>

        <EuiFlexItem grow={1}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Top Talkers</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiBasicTable items={TOP_TALKERS} columns={talkerColumns as any} />
          </EuiPanel>
          <EuiSpacer size="m" />
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>DNS Queries</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiBasicTable items={DNS_QUERIES} columns={dnsColumns as any} />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

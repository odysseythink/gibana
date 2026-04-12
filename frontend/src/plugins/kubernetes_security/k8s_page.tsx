// frontend/src/plugins/kubernetes_security/k8s_page.tsx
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
import { useChrome } from '../../services/chrome';

interface ClusterInfo {
  name: string;
  version: string;
  nodes: number;
  pods: number;
  namespaces: number;
}

interface PodSecurity {
  id: string;
  name: string;
  namespace: string;
  image: string;
  privileged: boolean;
  run_as_root: boolean;
  host_network: boolean;
  risk: 'low' | 'medium' | 'high';
}

interface ContainerEvent {
  id: string;
  container: string;
  pod: string;
  namespace: string;
  event_type: string;
  message: string;
  timestamp: string;
}

const CLUSTER: ClusterInfo = {
  name: 'prod-cluster',
  version: 'v1.28.5',
  nodes: 5,
  pods: 42,
  namespaces: 8,
};

const POD_SECURITY: PodSecurity[] = [
  { id: '1', name: 'nginx-deployment-abc', namespace: 'default', image: 'nginx:1.25', privileged: false, run_as_root: false, host_network: false, risk: 'low' },
  { id: '2', name: 'debug-pod-xyz', namespace: 'kube-system', image: 'busybox:latest', privileged: true, run_as_root: true, host_network: true, risk: 'high' },
  { id: '3', name: 'api-server-pod', namespace: 'production', image: 'myapp:v2.1', privileged: false, run_as_root: false, host_network: false, risk: 'low' },
  { id: '4', name: 'monitoring-agent', namespace: 'monitoring', image: 'prometheus:v2.47', privileged: false, run_as_root: true, host_network: false, risk: 'medium' },
];

const CONTAINER_EVENTS: ContainerEvent[] = [
  { id: '1', container: 'debug-pod-xyz', pod: 'debug-pod-xyz', namespace: 'kube-system', event_type: 'exec', message: 'Shell opened in privileged container', timestamp: new Date(Date.now() - 300000).toISOString() },
  { id: '2', container: 'nginx-deployment-abc', pod: 'nginx-deployment-abc', namespace: 'default', event_type: 'image_pull', message: 'Image nginx:1.25 pulled', timestamp: new Date(Date.now() - 600000).toISOString() },
  { id: '3', container: 'api-server-pod', pod: 'api-server-pod', namespace: 'production', event_type: 'started', message: 'Container started', timestamp: new Date(Date.now() - 3600000).toISOString() },
];

export default function K8sPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Kubernetes Security' }]);
  }, [setBreadcrumbs]);

  const podColumns = [
    { field: 'name', name: 'Pod', render: (n: string) => <strong>{n}</strong> },
    { field: 'namespace', name: 'Namespace', width: '120px' },
    { field: 'image', name: 'Image', width: '200px' },
    {
      field: 'privileged',
      name: 'Privileged',
      width: '100px',
      render: (v: boolean) => (
        <EuiHealth color={v ? 'danger' : 'success'}>{v ? 'Yes' : 'No'}</EuiHealth>
      ),
    },
    {
      field: 'run_as_root',
      name: 'Root',
      width: '80px',
      render: (v: boolean) => (
        <EuiHealth color={v ? 'warning' : 'success'}>{v ? 'Yes' : 'No'}</EuiHealth>
      ),
    },
    {
      field: 'host_network',
      name: 'Host Network',
      width: '110px',
      render: (v: boolean) => (
        <EuiHealth color={v ? 'danger' : 'success'}>{v ? 'Yes' : 'No'}</EuiHealth>
      ),
    },
    {
      field: 'risk',
      name: 'Risk',
      width: '80px',
      render: (r: string) => (
        <EuiBadge color={r === 'high' ? 'danger' : r === 'medium' ? 'warning' : 'success'}>{r}</EuiBadge>
      ),
    },
  ];

  const eventColumns = [
    { field: 'event_type', name: 'Event', width: '120px', render: (e: string) => <EuiBadge color="hollow">{e}</EuiBadge> },
    { field: 'container', name: 'Container' },
    { field: 'namespace', name: 'Namespace', width: '120px' },
    { field: 'message', name: 'Message' },
    {
      field: 'timestamp',
      name: 'Time',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const highRiskPods = POD_SECURITY.filter((p) => p.risk === 'high').length;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Kubernetes Security</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={CLUSTER.nodes} description="Nodes" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={CLUSTER.pods} description="Pods" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={highRiskPods}
              description="High Risk Pods"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={CLUSTER.namespaces} description="Namespaces" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center">
          <EuiFlexItem>
            <EuiTitle size="s"><h3>Pod Security</h3></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiBadge color="primary">Cluster: {CLUSTER.name} ({CLUSTER.version})</EuiBadge>
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={POD_SECURITY} columns={podColumns as any} />
      </EuiPanel>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Container Events</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={CONTAINER_EVENTS} columns={eventColumns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

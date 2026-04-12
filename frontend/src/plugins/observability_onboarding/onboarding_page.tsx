import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiText,
  EuiSpacer,
  EuiSteps,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiIcon,
  EuiCodeBlock,
  EuiButton,
  EuiPanel,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

type DataType = 'logs' | 'metrics' | 'apm';

const INSTALL_STEPS: Record<DataType, Array<{ title: string; children: React.ReactNode }>> = {
  logs: [
    {
      title: 'Install Filebeat',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {`curl -L -O https://artifacts.elastic.co/downloads/beats/filebeat/filebeat-8.x-linux-x86_64.tar.gz
tar xzvf filebeat-8.x-linux-x86_64.tar.gz`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Configure Filebeat',
      children: (
        <EuiCodeBlock language="yaml" fontSize="s" isCopyable>
          {`filebeat.inputs:
  - type: filestream
    paths:
      - /var/log/*.log

output.elasticsearch:
  hosts: ["https://localhost:9200"]
  username: "elastic"
  password: "changeme"`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Start Filebeat',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {'./filebeat -e -c filebeat.yml'}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Verify data',
      children: (
        <EuiText size="s">
          <p>Navigate to <strong>Logs</strong> in the sidebar to view your ingested log data.</p>
        </EuiText>
      ),
    },
  ],
  metrics: [
    {
      title: 'Install Metricbeat',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {`curl -L -O https://artifacts.elastic.co/downloads/beats/metricbeat/metricbeat-8.x-linux-x86_64.tar.gz
tar xzvf metricbeat-8.x-linux-x86_64.tar.gz`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Configure Metricbeat',
      children: (
        <EuiCodeBlock language="yaml" fontSize="s" isCopyable>
          {`metricbeat.modules:
  - module: system
    metricsets: [cpu, memory, network, filesystem]
    period: 10s

output.elasticsearch:
  hosts: ["https://localhost:9200"]
  username: "elastic"
  password: "changeme"`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Start Metricbeat',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {'./metricbeat -e -c metricbeat.yml'}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Verify data',
      children: (
        <EuiText size="s">
          <p>Navigate to <strong>Infrastructure</strong> in the sidebar to see your hosts.</p>
        </EuiText>
      ),
    },
  ],
  apm: [
    {
      title: 'Start APM Server',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {`./apm-server -e \\
  -E apm-server.host="0.0.0.0:8200" \\
  -E output.elasticsearch.hosts=["localhost:9200"]`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Instrument your application',
      children: (
        <EuiCodeBlock language="bash" fontSize="s" isCopyable>
          {`# Node.js example
npm install elastic-apm-node --save
# In your app entry point:
require('elastic-apm-node').start({
  serviceName: 'my-app',
  serverUrl: 'http://localhost:8200',
})`}
        </EuiCodeBlock>
      ),
    },
    {
      title: 'Verify traces',
      children: (
        <EuiText size="s">
          <p>Navigate to <strong>APM</strong> in the sidebar to see your services and traces.</p>
        </EuiText>
      ),
    },
  ],
};

const DATA_TYPE_OPTIONS = [
  { id: 'logs', label: 'Logs' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'apm', label: 'APM Traces' },
];

const DATA_TYPE_ICONS: Record<DataType, string> = {
  logs: 'logsApp',
  metrics: 'monitoringApp',
  apm: 'apmApp',
};

export default function OnboardingPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<DataType>('logs');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Observability Onboarding' }]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Add Observability Data</h1></EuiTitle>
      <EuiText color="subdued"><p>Follow the steps below to start ingesting logs, metrics, or APM traces into Elasticsearch.</p></EuiText>
      <EuiSpacer size="l" />

      <EuiFlexGroup wrap gutterSize="l" style={{ marginBottom: 24 }}>
        {DATA_TYPE_OPTIONS.map((opt) => (
          <EuiFlexItem key={opt.id} style={{ minWidth: 180 }}>
            <EuiCard
              icon={<EuiIcon type={DATA_TYPE_ICONS[opt.id as DataType]} size="xxl" />}
              title={opt.label}
              description=""
              onClick={() => setSelected(opt.id as DataType)}
              style={{ border: selected === opt.id ? '2px solid #0079A5' : '2px solid transparent' }}
            />
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>

      <EuiPanel paddingSize="l">
        <EuiTitle size="s"><h2>Setup: {DATA_TYPE_OPTIONS.find((o) => o.id === selected)?.label}</h2></EuiTitle>
        <EuiSpacer />
        <EuiSteps steps={INSTALL_STEPS[selected]} />
      </EuiPanel>

      <EuiSpacer />
      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => navigate('/app/observability')}>
            Go to Overview
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

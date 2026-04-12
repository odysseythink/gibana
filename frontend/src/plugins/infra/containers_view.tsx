import React, { useEffect } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiEmptyPrompt,
  EuiBadge,
  EuiHealth,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

// Container listing page — data comes from metricbeat container metrics.
// In this release the backend aggregate is provided by the infra hosts endpoint;
// a dedicated containers endpoint is planned for a future wave.
export default function ContainersViewPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Infrastructure', href: '/app/metrics' },
      { text: 'Containers' },
    ]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Infrastructure — Containers</h1></EuiTitle>
      <EuiSpacer />
      <EuiEmptyPrompt
        iconType="monitoringApp"
        title={<h2>No containers found</h2>}
        body={
          <p>
            Deploy Metricbeat with the Docker or Kubernetes module to collect container metrics. Container inventory will appear here once data is ingested into <code>metricbeat-*</code> indices.
          </p>
        }
      />
    </EuiPageTemplate.Section>
  );
}

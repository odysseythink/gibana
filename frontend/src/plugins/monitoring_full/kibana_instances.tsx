// frontend/src/plugins/monitoring_full/kibana_instances.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBadge,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { listKibanaInstances } from './service';
import { useChrome } from '../../services/chrome';

export default function KibanaInstancesPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Monitoring', href: '/app/monitoring' },
      { text: 'Kibana Instances' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['monitoring-kibana'],
    queryFn: () => listKibanaInstances('_local'),
  });
  const instances = data?.kibana ?? [];

  const columns = [
    { field: 'name', name: 'Instance Name' },
    { field: 'version', name: 'Version' },
    {
      field: 'status',
      name: 'Status',
      render: (s: string) => (
        <EuiBadge color={s === 'green' ? 'success' : 'danger'}>{s}</EuiBadge>
      ),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Kibana Instances</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : (
        <EuiBasicTable items={instances} columns={columns as any} rowHeader="name" />
      )}
    </EuiPageTemplate.Section>
  );
}

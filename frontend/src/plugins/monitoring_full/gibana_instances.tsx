// frontend/src/plugins/monitoring_full/gibana_instances.tsx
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
import { listGibanaInstances } from './service';
import { useChrome } from '../../services/chrome';

export default function GibanaInstancesPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Monitoring', href: '/app/monitoring' },
      { text: 'Gibana Instances' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['monitoring-gibana'],
    queryFn: () => listGibanaInstances('_local'),
  });
  const instances = data?.gibana ?? [];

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
      <EuiTitle><h1>Gibana Instances</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : (
        <EuiBasicTable items={instances} columns={columns as any} rowHeader="name" />
      )}
    </EuiPageTemplate.Section>
  );
}

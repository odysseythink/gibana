import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiHealth,
  EuiBadge,
} from '@elastic/eui';
import { listServices, APMService } from './service';
import { useChrome } from '../../services/chrome';

export default function ServiceInventoryPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'APM', href: '/app/apm' }, { text: 'Services' }]);
  }, [setBreadcrumbs]);

  const { data: services = [], isLoading, isError } = useQuery({
    queryKey: ['apm', 'services'],
    queryFn: listServices,
    refetchInterval: 30000,
  });

  const columns = [
    {
      field: 'name',
      name: 'Service Name',
      render: (name: string) => (
        <a onClick={() => navigate(`/app/apm/services/${encodeURIComponent(name)}`)} style={{ cursor: 'pointer' }}>
          {name}
        </a>
      ),
    },
    {
      field: 'language',
      name: 'Language',
      render: (lang?: string) => lang ? <EuiBadge color="hollow">{lang}</EuiBadge> : '-',
      width: '120px',
    },
    {
      field: 'avgLatencyMs',
      name: 'Avg Latency',
      render: (ms: number) => `${ms.toFixed(1)} ms`,
      width: '130px',
    },
    {
      field: 'throughputRpm',
      name: 'Throughput',
      render: (rpm: number) => `${rpm.toFixed(1)} rpm`,
      width: '130px',
    },
    {
      field: 'errorRate',
      name: 'Error Rate',
      render: (rate: number) => {
        const color = rate > 5 ? 'danger' : rate > 1 ? 'warning' : 'success';
        return <EuiHealth color={color}>{`${(rate * 100).toFixed(2)}%`}</EuiHealth>;
      },
      width: '130px',
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>APM — Services</h1></EuiTitle>
      <EuiSpacer />
      {isError || services.length === 0 ? (
        <EuiEmptyPrompt
          iconType="apmApp"
          title={<h2>No services found</h2>}
          body={<p>Instrument your applications with an Elastic APM agent to see them here.</p>}
        />
      ) : (
        <EuiBasicTable items={services} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

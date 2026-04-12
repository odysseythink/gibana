// frontend/src/plugins/reporting/jobs_page.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBadge,
  EuiBasicTable,
  EuiButton,
  EuiEmptyPrompt,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { listJobs, downloadUrl, type ReportJob } from './service';
import { useChrome } from '../../services/chrome';

const statusColor: Record<string, 'default' | 'warning' | 'success' | 'danger'> = {
  pending: 'default',
  processing: 'warning',
  completed: 'success',
  failed: 'danger',
};

export default function ReportingJobsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Reporting' },
    ]);
  }, [setBreadcrumbs]);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['reporting-jobs'],
    queryFn: listJobs,
  });

  const columns = [
    { field: 'title', name: 'Title', width: '35%' },
    { field: 'type', name: 'Type', width: '80px', render: (t: string) => t.toUpperCase() },
    {
      field: 'status',
      name: 'Status',
      width: '120px',
      render: (s: string) => (
        <EuiBadge color={statusColor[s] ?? 'default'}>{s}</EuiBadge>
      ),
    },
    {
      field: 'created_at',
      name: 'Created',
      render: (t: string) => t ? new Date(t).toLocaleString() : '-',
    },
    {
      name: 'Actions',
      width: '100px',
      render: (job: ReportJob) =>
        job.status === 'completed' ? (
          <EuiButton size="s" href={downloadUrl(job.id)} download>
            Download
          </EuiButton>
        ) : null,
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Reporting</h1></EuiTitle>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : jobs.length === 0 ? (
        <EuiEmptyPrompt
          iconType="reportingApp"
          title={<h2>No report jobs</h2>}
          body={<p>Generate reports from dashboards or visualizations using the Share menu.</p>}
        />
      ) : (
        <EuiBasicTable
          items={jobs}
          columns={columns as any}
          rowHeader="title"
        />
      )}
    </EuiPageTemplate.Section>
  );
}

import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiBadge,
} from '@elastic/eui';
import { listDataFrameAnalytics, DataFrameAnalyticsJob } from './api';
import { useChrome } from '../../services/chrome';

function getAnalysisType(job: DataFrameAnalyticsJob): string {
  if (!job.analysis) return 'unknown';
  const keys = Object.keys(job.analysis);
  return keys[0] ?? 'unknown';
}

const stateColor = (state?: string) => {
  if (state === 'started') return 'success';
  if (state === 'stopped') return 'default';
  if (state === 'failed') return 'danger';
  return 'warning';
};

export default function DataFrameAnalyticsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'Data Frame Analytics' },
    ]);
  }, [setBreadcrumbs]);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['ml', 'data_frame_analytics'],
    queryFn: listDataFrameAnalytics,
  });

  const columns = [
    { field: 'id', name: 'Job ID', sortable: true },
    { field: 'description', name: 'Description', render: (v?: string) => v || '-' },
    {
      name: 'Analysis Type',
      render: (job: DataFrameAnalyticsJob) => (
        <EuiBadge color="hollow">{getAnalysisType(job)}</EuiBadge>
      ),
      width: '160px',
    },
    {
      field: 'state',
      name: 'State',
      render: (state?: string) => (
        <EuiBadge color={stateColor(state)}>{state ?? 'unknown'}</EuiBadge>
      ),
      width: '120px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Data Frame Analytics Jobs</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : jobs.length === 0 ? (
        <EuiEmptyPrompt
          iconType="machineLearningApp"
          title={<h2>No analytics jobs</h2>}
          body={<p>Create an analytics job to run outlier detection, regression, or classification on your data.</p>}
        />
      ) : (
        <EuiBasicTable items={jobs} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

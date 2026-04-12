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
import { listTrainedModels, TrainedModel } from './api';
import { useChrome } from '../../services/chrome';

export default function TrainedModelsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'Trained Models' },
    ]);
  }, [setBreadcrumbs]);

  const { data: models = [], isLoading } = useQuery({
    queryKey: ['ml', 'trained_models'],
    queryFn: listTrainedModels,
  });

  const columns = [
    { field: 'model_id', name: 'Model ID', sortable: true },
    {
      field: 'model_type',
      name: 'Type',
      render: (t?: string) => t ? <EuiBadge color="hollow">{t}</EuiBadge> : '-',
      width: '160px',
    },
    { field: 'description', name: 'Description', render: (v?: string) => v || '-' },
    {
      field: 'create_time',
      name: 'Created',
      render: (ts?: number) => ts ? new Date(ts).toLocaleString() : '-',
      width: '180px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Trained Models</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : models.length === 0 ? (
        <EuiEmptyPrompt
          iconType="machineLearningApp"
          title={<h2>No trained models</h2>}
          body={<p>Train models with data frame analytics or upload models using the Eland client.</p>}
        />
      ) : (
        <EuiBasicTable items={models} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

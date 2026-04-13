import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiButton,
  EuiLoadingSpinner,
  EuiHealth,
  EuiText,
  EuiBadge,
  EuiIcon,
} from '@elastic/eui';
import { listSampleDatasets, installSampleDataset, removeSampleDataset, SampleDataset } from './api';
import { useChrome } from '../../services/chrome';

const datasetIcons: Record<string, string> = {
  ecommerce: 'tag',
  flights: 'visMapCoordinate',
  logs: 'logsApp',
};

export default function SampleDataPage() {
  const { setBreadcrumbs } = useChrome();
  const queryClient = useQueryClient();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Sample Data' }]);
  }, [setBreadcrumbs]);

  const { data: datasets = [], isLoading } = useQuery({
    queryKey: ['sample_data'],
    queryFn: listSampleDatasets,
  });

  const installMutation = useMutation({
    mutationFn: installSampleDataset,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sample_data'] }),
  });

  const removeMutation = useMutation({
    mutationFn: removeSampleDataset,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sample_data'] }),
  });

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Sample Data</h1></EuiTitle>
      <EuiSpacer size="s" />
      <EuiText color="subdued" size="s">
        <p>Add sample data to explore Gibana's features without connecting to your own data.</p>
      </EuiText>
      <EuiSpacer />

      <EuiFlexGroup wrap>
        {datasets.map((ds: SampleDataset) => (
          <EuiFlexItem key={ds.id} style={{ minWidth: 300, maxWidth: 380 }}>
            <EuiCard
              icon={<EuiIcon size="xxl" type={datasetIcons[ds.id] ?? 'database'} />}
              title={ds.name}
              description={ds.description}
              footer={
                <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
                  <EuiFlexItem>
                    <EuiFlexGroup gutterSize="s" alignItems="center">
                      <EuiFlexItem grow={false}>
                        <EuiHealth color={ds.installed ? 'success' : 'subdued'}>
                          {ds.installed ? 'Installed' : 'Not installed'}
                        </EuiHealth>
                      </EuiFlexItem>
                      <EuiFlexItem grow={false}>
                        <EuiBadge color="hollow">{ds.docCount.toLocaleString()} docs</EuiBadge>
                      </EuiFlexItem>
                    </EuiFlexGroup>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    {ds.installed ? (
                      <EuiButton
                        size="s"
                        color="danger"
                        isLoading={removeMutation.isPending && removeMutation.variables === ds.id}
                        onClick={() => removeMutation.mutate(ds.id)}
                      >
                        Remove
                      </EuiButton>
                    ) : (
                      <EuiButton
                        size="s"
                        fill
                        isLoading={installMutation.isPending && installMutation.variables === ds.id}
                        onClick={() => installMutation.mutate(ds.id)}
                      >
                        Add data
                      </EuiButton>
                    )}
                  </EuiFlexItem>
                </EuiFlexGroup>
              }
            />
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

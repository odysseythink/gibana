// frontend/src/plugins/visualize/VisualizeListPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiBadge,
} from '@elastic/eui';
import { listVisualizations, deleteVisualization } from './service';
import { Visualization } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function VisualizeListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Visualize' }]);
  }, [setBreadcrumbs]);

  const { data: visualizations = [], isLoading } = useQuery({
    queryKey: ['visualizations'],
    queryFn: listVisualizations,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVisualization,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visualizations'] });
      toasts.addSuccess('Visualization deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'title',
      name: 'Title',
      render: (title: string, item: Visualization) => (
        <a onClick={() => navigate(`/app/visualize/edit/${item.id}`)}>{title}</a>
      ),
    },
    { field: 'type', name: 'Type', render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>, width: '120px' },
    { field: 'description', name: 'Description' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this visualization',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Visualization) => setDeleteId(item.id!),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Visualize</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/visualize/edit/new')}>
            Create visualization
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {visualizations.length === 0 ? (
        <EuiEmptyPrompt
          iconType="visualizeApp"
          title={<h2>No visualizations yet</h2>}
          body={<p>Create a chart from your data to start building dashboards.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/visualize/edit/new')}>Create visualization</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={visualizations} columns={columns as any} />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete visualization?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

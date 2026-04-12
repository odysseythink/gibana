// frontend/src/plugins/dashboard/DashboardListPage.tsx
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
} from '@elastic/eui';
import { listDashboards, deleteDashboard, Dashboard } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function DashboardListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Dashboards' }]);
  }, [setBreadcrumbs]);

  const { data: dashboards = [], isLoading } = useQuery({
    queryKey: ['dashboards'],
    queryFn: listDashboards,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDashboard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      toasts.addSuccess('Dashboard deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'title',
      name: 'Title',
      render: (title: string, item: Dashboard) => (
        <a onClick={() => navigate(`/app/dashboards/view/${item.id}`)}>{title}</a>
      ),
    },
    { field: 'description', name: 'Description' },
    { field: 'panels', name: 'Panels', render: (panels: any[]) => String(panels?.length || 0), width: '100px' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit this dashboard',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: Dashboard) => navigate(`/app/dashboards/edit/${item.id}`),
        },
        {
          name: 'Delete',
          description: 'Delete this dashboard',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Dashboard) => setDeleteId(item.id!),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Dashboards</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/dashboards/edit/new')}>
            Create dashboard
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {dashboards.length === 0 ? (
        <EuiEmptyPrompt
          iconType="dashboardApp"
          title={<h2>No dashboards yet</h2>}
          body={<p>Create a dashboard to visualize your data.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/dashboards/edit/new')}>Create dashboard</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={dashboards} columns={columns as any} />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete dashboard?"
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

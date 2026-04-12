import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiHealth,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiTabs,
  EuiTab,
} from '@elastic/eui';
import { listIndices, deleteIndex, IndexSummary } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { IndexDetailsFlyout } from './IndexDetailsFlyout';
import { CreateIndexFlyout } from './CreateIndexFlyout';
import { useNavigate } from 'react-router-dom';

export default function IndexListPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [detailName, setDetailName] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Index Management' },
    ]);
  }, [setBreadcrumbs]);

  const { data: indices = [], isLoading, error } = useQuery({
    queryKey: ['indices'],
    queryFn: listIndices,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteIndex,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indices'] });
      toasts.addSuccess(`Index ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete index' });
    },
  });

  const columns: Array<EuiBasicTableColumn<IndexSummary>> = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string) => <a onClick={() => setDetailName(name)}>{name}</a>,
    },
    {
      field: 'health',
      name: 'Health',
      render: (h: string) => (
        <EuiHealth color={h === 'green' ? 'success' : h === 'yellow' ? 'warning' : 'danger'}>
          {h}
        </EuiHealth>
      ),
    },
    { field: 'status', name: 'Status' },
    { field: 'docs_count', name: 'Docs' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this index',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: IndexSummary) => setDeleteName(item.name),
        },
      ],
    },
  ];

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }
  if (error) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut title="Could not load indices" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTabs>
        <EuiTab isSelected>Indices</EuiTab>
        <EuiTab onClick={() => navigate('/app/management/data/index_management/templates')}>
          Templates
        </EuiTab>
      </EuiTabs>
      <EuiSpacer />
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Index Management</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreateOpen(true)}>
            Create index
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {indices.length === 0 ? (
        <EuiEmptyPrompt
          iconType="indexSettings"
          title={<h2>No indices yet</h2>}
          body={<p>Create an index to start storing documents.</p>}
          actions={
            <EuiButton fill onClick={() => setCreateOpen(true)}>
              Create index
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={indices} columns={columns} />
      )}

      {detailName && (
        <IndexDetailsFlyout name={detailName} onClose={() => setDetailName(null)} />
      )}
      {createOpen && (
        <CreateIndexFlyout
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            setCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: ['indices'] });
            toasts.addSuccess('Index created');
          }}
        />
      )}
      {deleteName && (
        <EuiConfirmModal
          title={`Delete ${deleteName}?`}
          onCancel={() => setDeleteName(null)}
          onConfirm={() => deleteMutation.mutate(deleteName)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will permanently delete the index and all its documents.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

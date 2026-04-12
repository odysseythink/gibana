// frontend/src/plugins/data_views/DataViewList.tsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiEmptyPrompt,
  EuiIcon,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
} from '@elastic/eui';
import { listDataViews, deleteDataView, DataView } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function DataViewList() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Data Views' },
    ]);
  }, [setBreadcrumbs]);

  const { data: dataViews = [], isLoading, error } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDataView,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dataViews'] });
      toasts.addSuccess('Data view deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete data view' });
    },
  });

  if (error) {
    return (
      <EuiPageTemplate.Section>
        <EuiEmptyPrompt
          iconType="alert"
          color="danger"
          title={<h2>Could not connect to Elastigo</h2>}
          body={<p>{(error as Error).message}</p>}
        />
      </EuiPageTemplate.Section>
    );
  }

  if (!isLoading && dataViews.length === 0) {
    return (
      <EuiPageTemplate.Section>
        <EuiEmptyPrompt
          iconType="indexPatternApp"
          title={<h2>Create your first data view</h2>}
          body={
            <p>
              Data views tell Kibana which Elastigo indices to explore. You need at least one to get
              started with Discover.
            </p>
          }
          actions={
            <EuiButton fill onClick={() => navigate('/app/management/kibana/dataViews/create')}>
              Create data view
            </EuiButton>
          }
        />
      </EuiPageTemplate.Section>
    );
  }

  const columns: Array<EuiBasicTableColumn<DataView>> = [
    {
      field: 'title',
      name: 'Name',
      render: (title: string, item: DataView) => (
        <a onClick={() => navigate(`/app/management/kibana/dataViews/${item.id}`)}>
          <EuiIcon type="indexPatternApp" /> {item.name || title}
        </a>
      ),
    },
    { field: 'title', name: 'Index pattern' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this data view',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: DataView) => setDeleteId(item.id!),
        },
      ],
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Data Views</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => navigate('/app/management/kibana/dataViews/create')}>
            Create data view
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiBasicTable items={dataViews} columns={columns} loading={isLoading} />

      {deleteId && (
        <EuiConfirmModal
          title="Delete data view?"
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

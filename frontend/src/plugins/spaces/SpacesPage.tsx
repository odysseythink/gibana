import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiAvatar,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { listSpaces, deleteSpace, Space } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { SpaceEditor } from './SpaceEditor';

export default function SpacesPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Space | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Stack Management', href: '/app/management' }, { text: 'Spaces' }]);
  }, [setBreadcrumbs]);

  const { data: spaces = [], isLoading, error } = useQuery({
    queryKey: ['spaces'],
    queryFn: listSpaces,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSpace,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      toasts.addSuccess('Space deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Space) => (
        <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiAvatar
              name={item.name || item.id}
              size="s"
              initials={item.initials || item.name?.charAt(0).toUpperCase()}
              color={item.color || '#00BFB3'}
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <a onClick={() => setEditing(item)}>{name}</a>
          </EuiFlexItem>
        </EuiFlexGroup>
      ),
    },
    { field: 'id', name: 'ID' },
    { field: 'description', name: 'Description' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this space',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Space) => setDeleteId(item.id),
          available: (item: Space) => item.id !== 'default',
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (error) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut title="Could not load spaces" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Spaces</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreating(true)}>Create space</EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {spaces.length === 0 ? (
        <EuiEmptyPrompt
          iconType="spacesApp"
          title={<h2>No spaces yet</h2>}
          body={<p>Create a space to organize dashboards, data views, and saved searches.</p>}
          actions={<EuiButton fill onClick={() => setCreating(true)}>Create space</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={spaces} columns={columns as any} />
      )}

      {(editing || creating) && (
        <SpaceEditor
          initial={editing}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSuccess={() => {
            setEditing(null);
            setCreating(false);
            queryClient.invalidateQueries({ queryKey: ['spaces'] });
            toasts.addSuccess('Space saved');
          }}
        />
      )}
      {deleteId && (
        <EuiConfirmModal
          title={`Delete ${deleteId}?`}
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>All saved objects in this space will remain but will no longer be accessible through the space switcher.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

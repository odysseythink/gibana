import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiBadge,
} from '@elastic/eui';
import { listTransforms, deleteTransform, startTransform, stopTransform } from './service';
import type { Transform } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { TransformEditor } from './transform_editor';

export default function TransformList() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Transforms' },
    ]);
  }, [setBreadcrumbs]);

  const { data: transforms = [], isLoading, error } = useQuery({
    queryKey: ['transforms'],
    queryFn: listTransforms,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTransform,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transforms'] });
      toasts.addSuccess(`Transform ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete transform' });
    },
  });

  const startMutation = useMutation({
    mutationFn: startTransform,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['transforms'] });
      toasts.addSuccess(`Transform ${id} started`);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to start transform' });
    },
  });

  const stopMutation = useMutation({
    mutationFn: stopTransform,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['transforms'] });
      toasts.addSuccess(`Transform ${id} stopped`);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to stop transform' });
    },
  });

  const getSourceIndex = (t: Transform): string => {
    const cfg = t.config as Record<string, unknown> | undefined;
    const source = (cfg?.source ?? t.source) as { index?: string | string[] } | undefined;
    if (!source?.index) return '-';
    return Array.isArray(source.index) ? source.index.join(', ') : source.index;
  };

  const getDestIndex = (t: Transform): string => {
    const cfg = t.config as Record<string, unknown> | undefined;
    const dest = (cfg?.dest ?? t.dest) as { index?: string } | undefined;
    return dest?.index ?? '-';
  };

  const getState = (t: Transform): string => {
    return t.state ?? 'unknown';
  };

  const columns: Array<EuiBasicTableColumn<Transform>> = [
    { field: 'id', name: 'ID' },
    {
      name: 'Source Index',
      render: (t: Transform) => getSourceIndex(t),
    },
    {
      name: 'Destination Index',
      render: (t: Transform) => getDestIndex(t),
    },
    {
      name: 'State',
      render: (t: Transform) => {
        const state = getState(t);
        const color = state === 'started' ? 'success' : state === 'stopped' ? 'default' : 'warning';
        return <EuiBadge color={color}>{state}</EuiBadge>;
      },
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Start',
          description: 'Start this transform',
          icon: 'play',
          type: 'icon',
          onClick: (item: Transform) => startMutation.mutate(item.id),
        },
        {
          name: 'Stop',
          description: 'Stop this transform',
          icon: 'stop',
          type: 'icon',
          onClick: (item: Transform) => stopMutation.mutate(item.id),
        },
        {
          name: 'Delete',
          description: 'Delete this transform',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: Transform) => setDeleteName(item.id),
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
        <EuiCallOut title="Could not load transforms" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Transforms</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreateOpen(true)}>
            Create transform
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {transforms.length === 0 ? (
        <EuiEmptyPrompt
          iconType="cluster"
          title={<h2>No transforms yet</h2>}
          body={<p>Create a transform to pivot and aggregate your data.</p>}
          actions={
            <EuiButton fill onClick={() => setCreateOpen(true)}>
              Create transform
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={transforms} columns={columns} />
      )}

      {createOpen && (
        <TransformEditor
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            setCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: ['transforms'] });
            toasts.addSuccess('Transform created');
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
          <p>This will permanently delete the transform.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

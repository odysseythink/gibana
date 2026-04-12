// frontend/src/plugins/triggers_actions_ui/connectors_list.tsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiButton,
  EuiConfirmModal,
  EuiEmptyPrompt,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiSpacer,
  EuiTitle,
  EuiBadge,
} from '@elastic/eui';
import { listConnectors, deleteConnector, executeConnector, type Connector } from '../actions/service';
import { useToasts } from '../../services/notifications';

interface ConnectorsListProps {
  onCreateNew: () => void;
  onEdit: (connector: Connector) => void;
}

export function ConnectorsList({ onCreateNew, onEdit }: ConnectorsListProps) {
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: connectors = [], isLoading } = useQuery({
    queryKey: ['connectors'],
    queryFn: listConnectors,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteConnector,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connectors'] });
      toasts.addSuccess('Connector deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const testMutation = useMutation({
    mutationFn: ({ id }: { id: string }) =>
      executeConnector(id, { message: 'Test from Gibana', level: 'info' }),
    onSuccess: (result) => {
      if (result.status === 'ok') {
        toasts.addSuccess('Test succeeded');
      } else {
        toasts.addWarning(`Test failed: ${result.message}`);
      }
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Test failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Connector name',
      render: (name: string, item: Connector) => (
        <a onClick={() => onEdit(item)} style={{ cursor: 'pointer' }}>{name}</a>
      ),
    },
    {
      field: 'actionTypeId',
      name: 'Type',
      render: (id: string) => <EuiBadge>{id}</EuiBadge>,
      width: '180px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Test',
          description: 'Test connector',
          icon: 'play',
          type: 'icon' as const,
          onClick: (item: Connector) => testMutation.mutate({ id: item.id }),
        },
        {
          name: 'Edit',
          description: 'Edit connector',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: Connector) => onEdit(item),
        },
        {
          name: 'Delete',
          description: 'Delete connector',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Connector) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiLoadingSpinner size="xl" />;

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle size="s"><h2>Connectors</h2></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton iconType="plus" size="s" onClick={onCreateNew}>Create connector</EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      {connectors.length === 0 ? (
        <EuiEmptyPrompt
          iconType="link"
          title={<h3>No connectors</h3>}
          body={<p>Add connectors to send notifications through external services.</p>}
          actions={<EuiButton size="s" onClick={onCreateNew}>Create connector</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={connectors} columns={columns as any} rowHeader="name" />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete connector?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId!)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </>
  );
}

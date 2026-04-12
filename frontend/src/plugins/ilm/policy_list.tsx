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
import { listPolicies, deletePolicy } from './service';
import type { ILMPolicy } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { PolicyEditor } from './policy_editor';

export default function PolicyList() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [editPolicy, setEditPolicy] = useState<ILMPolicy | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Index Lifecycle Policies' },
    ]);
  }, [setBreadcrumbs]);

  const { data: policies = [], isLoading, error } = useQuery({
    queryKey: ['ilm-policies'],
    queryFn: listPolicies,
  });

  const deleteMutation = useMutation({
    mutationFn: deletePolicy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ilm-policies'] });
      toasts.addSuccess(`Policy ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete policy' });
    },
  });

  const getPhasesList = (policy: ILMPolicy): string[] => {
    if (!policy.policy?.phases) return [];
    return Object.keys(policy.policy.phases);
  };

  const columns: Array<EuiBasicTableColumn<ILMPolicy>> = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: ILMPolicy) => (
        <a onClick={() => setEditPolicy(item)} style={{ cursor: 'pointer' }}>{name}</a>
      ),
    },
    {
      field: 'version',
      name: 'Version',
      render: (v: number) => v ?? '-',
    },
    {
      name: 'Phases',
      render: (item: ILMPolicy) => (
        <EuiFlexGroup gutterSize="xs" wrap>
          {getPhasesList(item).map((phase) => (
            <EuiFlexItem grow={false} key={phase}>
              <EuiBadge color="hollow">{phase}</EuiBadge>
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      ),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit this policy',
          icon: 'pencil',
          type: 'icon',
          onClick: (item: ILMPolicy) => setEditPolicy(item),
        },
        {
          name: 'Delete',
          description: 'Delete this policy',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: ILMPolicy) => setDeleteName(item.name),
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
        <EuiCallOut title="Could not load ILM policies" color="danger" iconType="alert">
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
            <h1>Index Lifecycle Policies</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreateOpen(true)}>
            Create policy
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {policies.length === 0 ? (
        <EuiEmptyPrompt
          iconType="indexSettings"
          title={<h2>No policies yet</h2>}
          body={<p>Create an ILM policy to manage index lifecycle.</p>}
          actions={
            <EuiButton fill onClick={() => setCreateOpen(true)}>
              Create policy
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={policies} columns={columns} />
      )}

      {(createOpen || editPolicy) && (
        <PolicyEditor
          policy={editPolicy ?? undefined}
          onClose={() => {
            setCreateOpen(false);
            setEditPolicy(null);
          }}
          onSuccess={() => {
            setCreateOpen(false);
            setEditPolicy(null);
            queryClient.invalidateQueries({ queryKey: ['ilm-policies'] });
            toasts.addSuccess(editPolicy ? 'Policy updated' : 'Policy created');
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
          <p>This will permanently delete the ILM policy.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

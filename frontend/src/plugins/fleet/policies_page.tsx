import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiBadge,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiModal,
  EuiModalBody,
  EuiModalFooter,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiFieldText,
  EuiFormRow,
  EuiTextArea,
} from '@elastic/eui';
import { listAgentPolicies, createAgentPolicy, AgentPolicy } from './api';
import { useChrome } from '../../services/chrome';

export default function PoliciesPage() {
  const { setBreadcrumbs } = useChrome();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newNamespace, setNewNamespace] = useState('default');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Fleet', href: '/app/fleet' },
      { text: 'Agent Policies' },
    ]);
  }, [setBreadcrumbs]);

  const { data: policies = [], isLoading } = useQuery({
    queryKey: ['fleet', 'agent_policies'],
    queryFn: listAgentPolicies,
  });

  const createMutation = useMutation({
    mutationFn: createAgentPolicy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet', 'agent_policies'] });
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
      setNewNamespace('default');
    },
  });

  const columns = [
    { field: 'name', name: 'Name', sortable: true },
    { field: 'description', name: 'Description', render: (v?: string) => v || '-' },
    {
      field: 'namespace',
      name: 'Namespace',
      render: (v?: string) => <EuiBadge color="hollow">{v || 'default'}</EuiBadge>,
      width: '120px',
    },
    {
      field: 'is_default',
      name: 'Default',
      render: (v?: boolean) => v ? <EuiBadge color="primary">Default</EuiBadge> : '-',
      width: '100px',
    },
    {
      field: 'updated_at',
      name: 'Last Updated',
      render: (ts?: string) => ts ? new Date(ts).toLocaleString() : '-',
      width: '180px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Agent Policies</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowCreate(true)}>
            Create policy
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : policies.length === 0 ? (
        <EuiEmptyPrompt
          iconType="fleetApp"
          title={<h2>No agent policies</h2>}
          body={<p>Create an agent policy to define what data your agents will collect.</p>}
          actions={
            <EuiButton fill onClick={() => setShowCreate(true)}>
              Create policy
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={policies} columns={columns as any} />
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Agent Policy</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Name">
              <EuiFieldText
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="My Agent Policy"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Namespace">
              <EuiFieldText
                value={newNamespace}
                onChange={(e) => setNewNamespace(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Description">
              <EuiTextArea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                rows={3}
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowCreate(false)}>Cancel</EuiButton>
            <EuiButton
              fill
              isDisabled={!newName.trim()}
              isLoading={createMutation.isPending}
              onClick={() =>
                createMutation.mutate({
                  name: newName,
                  namespace: newNamespace,
                  description: newDesc,
                })
              }
            >
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

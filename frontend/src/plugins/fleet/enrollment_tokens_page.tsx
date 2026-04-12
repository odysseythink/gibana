import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiHealth,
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
  EuiCopy,
  EuiCode,
} from '@elastic/eui';
import { listEnrollmentKeys, createEnrollmentKey, EnrollmentKey } from './api';
import { useChrome } from '../../services/chrome';

export default function EnrollmentTokensPage() {
  const { setBreadcrumbs } = useChrome();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPolicyId, setNewPolicyId] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Fleet', href: '/app/fleet' },
      { text: 'Enrollment Tokens' },
    ]);
  }, [setBreadcrumbs]);

  const { data: keys = [], isLoading } = useQuery({
    queryKey: ['fleet', 'enrollment_keys'],
    queryFn: listEnrollmentKeys,
  });

  const createMutation = useMutation({
    mutationFn: createEnrollmentKey,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet', 'enrollment_keys'] });
      setShowCreate(false);
      setNewName('');
      setNewPolicyId('');
    },
  });

  const columns = [
    { field: 'name', name: 'Name', render: (v?: string) => v || '—' },
    {
      field: 'active',
      name: 'Status',
      render: (active: boolean) => (
        <EuiHealth color={active ? 'success' : 'default'}>{active ? 'Active' : 'Inactive'}</EuiHealth>
      ),
      width: '100px',
    },
    {
      field: 'api_key',
      name: 'Token',
      render: (key?: string) =>
        key ? (
          <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
            <EuiFlexItem>
              <EuiCode>{key.slice(0, 20)}…</EuiCode>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiCopy textToCopy={key}>
                {(copy) => (
                  <EuiButton size="s" iconType="copy" onClick={copy}>
                    Copy
                  </EuiButton>
                )}
              </EuiCopy>
            </EuiFlexItem>
          </EuiFlexGroup>
        ) : '-',
    },
    {
      field: 'policy_id',
      name: 'Policy ID',
      render: (id?: string) => id || '-',
      width: '160px',
    },
    {
      field: 'created_at',
      name: 'Created',
      render: (ts?: string) => ts ? new Date(ts).toLocaleString() : '-',
      width: '180px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Enrollment Tokens</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowCreate(true)}>
            Create token
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : keys.length === 0 ? (
        <EuiEmptyPrompt
          iconType="key"
          title={<h2>No enrollment tokens</h2>}
          body={<p>Create an enrollment token to enroll new Elastic Agents.</p>}
          actions={
            <EuiButton fill onClick={() => setShowCreate(true)}>
              Create token
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={keys} columns={columns as any} />
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Enrollment Token</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Name" helpText="Optional descriptive name">
              <EuiFieldText
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="My Enrollment Token"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Policy ID" helpText="Agent policy to associate with this token">
              <EuiFieldText
                value={newPolicyId}
                onChange={(e) => setNewPolicyId(e.target.value)}
                placeholder="Policy ID"
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowCreate(false)}>Cancel</EuiButton>
            <EuiButton
              fill
              isLoading={createMutation.isPending}
              onClick={() =>
                createMutation.mutate({
                  name: newName,
                  policy_id: newPolicyId,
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

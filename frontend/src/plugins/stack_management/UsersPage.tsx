// frontend/src/plugins/stack_management/UsersPage.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiConfirmModal,
  EuiBadge,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { listUsers, deleteUser, User } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { UserEditorFlyout } from './UserEditorFlyout';

export default function UsersPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<User | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteUsername, setDeleteUsername] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Users' },
    ]);
  }, [setBreadcrumbs]);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: listUsers,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toasts.addSuccess(`User ${deleteUsername} deleted`);
      setDeleteUsername(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'username',
      name: 'Username',
      render: (u: string, item: User) => <a onClick={() => setEditing(item)}>{u}</a>,
    },
    {
      field: 'roles',
      name: 'Roles',
      render: (roles: string[]) => (
        <>
          {(roles || []).map(r => (
            <EuiBadge key={r} color="hollow" style={{ marginRight: 4 }}>{r}</EuiBadge>
          ))}
        </>
      ),
    },
    { field: 'full_name', name: 'Full name' },
    { field: 'email', name: 'Email' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this user',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: User) => setDeleteUsername(item.username),
          available: (item: User) => item.username !== 'admin',
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Users</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => setCreating(true)}>Create user</EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {users.length === 0 ? (
        <EuiEmptyPrompt
          iconType="user"
          title={<h2>No users yet</h2>}
          body={<p>Create a user to grant access to Kibana.</p>}
          actions={<EuiButton fill onClick={() => setCreating(true)}>Create user</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={users} columns={columns as any} />
      )}

      {(editing || creating) && (
        <UserEditorFlyout
          initial={editing}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSuccess={() => {
            setEditing(null);
            setCreating(false);
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toasts.addSuccess('User saved');
          }}
        />
      )}
      {deleteUsername && (
        <EuiConfirmModal
          title={`Delete ${deleteUsername}?`}
          onCancel={() => setDeleteUsername(null)}
          onConfirm={() => deleteMutation.mutate(deleteUsername)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will permanently delete the user account.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

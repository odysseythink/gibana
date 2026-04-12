// frontend/src/plugins/stack_management/RolesPage.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiCallOut,
  EuiLoadingSpinner,
} from '@elastic/eui';
import { listRoles, Role } from './service';
import { useChrome } from '../../services/chrome';

export default function RolesPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Roles' },
    ]);
  }, [setBreadcrumbs]);

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: listRoles,
  });

  const columns = [
    { field: 'name', name: 'Name' },
    {
      field: 'cluster',
      name: 'Cluster privileges',
      render: (c: string[]) => (c || []).join(', ') || '-',
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Roles</h1></EuiTitle>
      <EuiSpacer />
      <EuiCallOut color="warning" iconType="alert" title="Read-only">
        <p>
          Role management is read-only in this version. Elastigo's <code>_security/role</code> endpoint
          is currently a stub. All authenticated users have superuser privileges.
        </p>
      </EuiCallOut>
      <EuiSpacer />
      {roles.length === 0 ? (
        <EuiCallOut size="s" iconType="iInCircle">
          <p>No roles defined. Elastigo's security model uses hardcoded roles per user.</p>
        </EuiCallOut>
      ) : (
        <EuiBasicTable items={roles as Role[]} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

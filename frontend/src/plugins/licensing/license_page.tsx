// frontend/src/plugins/licensing/license_page.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBadge,
  EuiCallOut,
  EuiDescriptionList,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { getLicenseInfo } from './service';
import { useChrome } from '../../services/chrome';

export default function LicensePage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'License Management' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['licensing-info'],
    queryFn: getLicenseInfo,
  });

  const license = data?.license;

  const statusColor = (status?: string) => {
    if (status === 'active') return 'success';
    if (status === 'expired') return 'danger';
    return 'warning';
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>License Management</h1></EuiTitle>
      <EuiSpacer />
      {isLoading && <EuiLoadingSpinner size="xl" />}
      {error && (
        <EuiCallOut title="Failed to load license info" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      )}
      {license && (
        <>
          <EuiBadge color={statusColor(license.status)}>
            {license.type?.toUpperCase() ?? 'UNKNOWN'} — {license.status?.toUpperCase() ?? 'UNKNOWN'}
          </EuiBadge>
          <EuiSpacer />
          <EuiDescriptionList
            listItems={[
              { title: 'License Type', description: license.type ?? '-' },
              { title: 'Status', description: license.status ?? '-' },
              { title: 'Issued To', description: license.issued_to ?? '-' },
              { title: 'Issuer', description: license.issuer ?? '-' },
              {
                title: 'Expiry Date',
                description: license.expiry_date
                  ? new Date(license.expiry_date).toLocaleDateString()
                  : '-',
              },
              { title: 'Max Nodes', description: String(license.max_nodes ?? 'Unlimited') },
            ]}
          />
          {license.status !== 'active' && (
            <>
              <EuiSpacer />
              <EuiCallOut title="License Upgrade" color="warning" iconType="alert">
                <p>
                  Your license is {license.status}. Upgrade to Platinum or Enterprise for full
                  functionality.
                </p>
              </EuiCallOut>
            </>
          )}
        </>
      )}
    </EuiPageTemplate.Section>
  );
}

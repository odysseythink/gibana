import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiEmptyPrompt,
  EuiButton,
  EuiBasicTable,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function InstalledIntegrationsPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Integrations', href: '/app/integrations' },
      { text: 'Installed Integrations' },
    ]);
  }, [setBreadcrumbs]);

  // In a real implementation, this would fetch from the backend
  const installed: Array<{ name: string; title: string; version: string }> = [];

  const columns = [
    { field: 'title', name: 'Name' },
    { field: 'version', name: 'Version', width: '120px' },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Installed Integrations</h1></EuiTitle>
      <EuiSpacer />
      {installed.length === 0 ? (
        <EuiEmptyPrompt
          iconType="package"
          title={<h2>No integrations installed</h2>}
          body={<p>Browse the integrations catalog to find and install integrations for your data sources.</p>}
          actions={
            <EuiButton fill onClick={() => navigate('/app/integrations')}>
              Browse integrations
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={installed} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

import React, { useEffect } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { ReindexForm } from './ReindexForm';

export default function ReindexPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Index Management', href: '/app/management/data/index_management' },
      { text: 'Reindex' },
    ]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle>
        <h1>Reindex</h1>
      </EuiTitle>
      <EuiSpacer />
      <EuiPanel>
        <ReindexForm />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

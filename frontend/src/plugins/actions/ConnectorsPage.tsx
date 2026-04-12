// frontend/src/plugins/actions/ConnectorsPage.tsx
import React, { useEffect, useState } from 'react';
import { EuiPageTemplate } from '@elastic/eui';
import { ConnectorsList } from './connectors_list';
import { ConnectorEditor } from './connector_editor';
import type { Connector } from './types';
import { useChrome } from '../../services/chrome';

export default function ConnectorsPage() {
  const { setBreadcrumbs } = useChrome();
  const [editConnector, setEditConnector] = useState<Connector | null | undefined>(undefined);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Connectors' },
    ]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <ConnectorsList
        onCreateNew={() => setEditConnector(null)}
        onEdit={(c) => setEditConnector(c)}
      />
      {editConnector !== undefined && (
        <ConnectorEditor
          connector={editConnector}
          onClose={() => setEditConnector(undefined)}
          onSaved={() => setEditConnector(undefined)}
        />
      )}
    </EuiPageTemplate.Section>
  );
}

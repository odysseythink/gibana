// frontend/src/plugins/triggers_actions_ui/TriggersActionsPage.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTab,
  EuiTabs,
  EuiSpacer,
} from '@elastic/eui';
import { RulesList } from './rules_list';
import { ConnectorsList } from './connectors_list';
import { ConnectorEditor } from '../actions/connector_editor';
import type { Connector } from '../actions/types';
import { useChrome } from '../../services/chrome';

type Tab = 'rules' | 'connectors';

export default function TriggersActionsPage() {
  const { setBreadcrumbs } = useChrome();
  const [activeTab, setActiveTab] = useState<Tab>('rules');
  const [editConnector, setEditConnector] = useState<Connector | null | undefined>(undefined);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Rules and Connectors' },
    ]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTabs>
        <EuiTab isSelected={activeTab === 'rules'} onClick={() => setActiveTab('rules')}>
          Rules
        </EuiTab>
        <EuiTab isSelected={activeTab === 'connectors'} onClick={() => setActiveTab('connectors')}>
          Connectors
        </EuiTab>
      </EuiTabs>
      <EuiSpacer size="l" />
      {activeTab === 'rules' && <RulesList />}
      {activeTab === 'connectors' && (
        <ConnectorsList
          onCreateNew={() => setEditConnector(null)}
          onEdit={(c) => setEditConnector(c)}
        />
      )}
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

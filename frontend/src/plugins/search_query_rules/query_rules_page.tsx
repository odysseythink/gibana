// frontend/src/plugins/search_query_rules/query_rules_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiBasicTable,
  EuiButton,
  EuiButtonIcon,
  EuiBadge,
  EuiText,
  EuiCallOut,
  EuiModal,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiModalBody,
  EuiModalFooter,
  EuiFieldText,
  EuiFormRow,
  EuiSelect,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

interface QueryRule {
  rule_id: string;
  type: string;
  priority: number;
}

interface Ruleset {
  ruleset_id: string;
  rules: QueryRule[];
}

export default function QueryRulesPage() {
  const { setBreadcrumbs } = useChrome();
  const [rulesets, setRulesets] = useState<Ruleset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newRulesetId, setNewRulesetId] = useState('');
  const [newRuleType, setNewRuleType] = useState('pinned');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Query Rules' }]);
  }, [setBreadcrumbs]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await http.fetch<{ rulesets: Ruleset[] }>('/api/search/query_rules');
      setRulesets(resp.rulesets ?? []);
    } catch {
      setRulesets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newRulesetId) return;
    setSaving(true);
    try {
      await http.fetch(`/api/search/query_rules/${newRulesetId}`, {
        method: 'PUT',
        body: { rules: [
          {
            rule_id: `rule-${Date.now()}`,
            type: newRuleType,
            priority: 1,
            criteria: [{ type: 'exact', metadata: 'query_string', values: ['example'] }],
            actions: { ids: [] },
          },
        ] },
      });
      setShowModal(false);
      setNewRulesetId('');
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create ruleset');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete ruleset "${id}"?`)) return;
    try {
      await http.fetch(`/api/search/query_rules/${id}`, { method: 'DELETE' });
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
    }
  };

  const columns = [
    { field: 'ruleset_id', name: 'Ruleset ID', render: (id: string) => <strong>{id}</strong> },
    {
      field: 'rules',
      name: 'Rules',
      render: (rules: QueryRule[]) => <EuiBadge>{rules?.length ?? 0}</EuiBadge>,
    },
    {
      name: 'Actions',
      render: (item: Ruleset) => (
        <EuiButtonIcon
          iconType="trash"
          color="danger"
          aria-label="Delete ruleset"
          onClick={() => handleDelete(item.ruleset_id)}
        />
      ),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l"><h1>Query Rules</h1></EuiTitle>
          <EuiText color="subdued">
            <p>Manage query rulesets to pin, boost, or exclude documents for specific queries.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowModal(true)}>
            Create ruleset
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="l" />

      {error && (
        <EuiCallOut title="Error" color="danger" iconType="alert">
          <p>{error}</p>
        </EuiCallOut>
      )}

      <EuiPanel hasBorder paddingSize="l">
        <EuiBasicTable
          loading={loading}
          items={rulesets}
          columns={columns as any}
          noItemsMessage="No query rulesets found."
        />
      </EuiPanel>

      {showModal && (
        <EuiModal onClose={() => setShowModal(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Query Ruleset</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Ruleset ID">
              <EuiFieldText
                value={newRulesetId}
                onChange={(e) => setNewRulesetId(e.target.value)}
                placeholder="my-ruleset"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Default rule type">
              <EuiSelect
                options={[
                  { value: 'pinned', text: 'Pinned' },
                  { value: 'exclude', text: 'Exclude' },
                ]}
                value={newRuleType}
                onChange={(e) => setNewRuleType(e.target.value)}
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowModal(false)}>Cancel</EuiButton>
            <EuiButton fill isLoading={saving} onClick={handleCreate} disabled={!newRulesetId}>
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

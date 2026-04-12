// frontend/src/plugins/search_synonyms/synonyms_page.tsx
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
  EuiTextArea,
  EuiFormRow,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

interface SynonymSet {
  id: string;
  count: number;
}

export default function SynonymsPage() {
  const { setBreadcrumbs } = useChrome();
  const [sets, setSets] = useState<SynonymSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newSetId, setNewSetId] = useState('');
  const [newSynonyms, setNewSynonyms] = useState('hello, hi, hey\nipod, i-pod, i pod');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Synonyms' }]);
  }, [setBreadcrumbs]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await http.fetch<{ results: SynonymSet[] }>('/api/search/synonyms');
      setSets(resp.results ?? []);
    } catch {
      setSets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const parseSynonyms = (raw: string) =>
    raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => ({
        id: `synonym-${i + 1}`,
        synonyms: line.split(',').map((s) => s.trim()),
      }));

  const handleCreate = async () => {
    if (!newSetId) return;
    setSaving(true);
    try {
      await http.fetch(`/api/search/synonyms/${newSetId}`, {
        method: 'PUT',
        body: { synonyms_set: parseSynonyms(newSynonyms) },
      });
      setShowModal(false);
      setNewSetId('');
      setNewSynonyms('hello, hi, hey\nipod, i-pod, i pod');
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create synonym set');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete synonym set "${id}"?`)) return;
    try {
      await http.fetch(`/api/search/synonyms/${id}`, { method: 'DELETE' });
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
    }
  };

  const columns = [
    { field: 'id', name: 'Set ID', render: (id: string) => <strong>{id}</strong> },
    {
      field: 'count',
      name: 'Synonym Rules',
      render: (count: number) => <EuiBadge>{count ?? 0}</EuiBadge>,
    },
    {
      name: 'Actions',
      render: (item: SynonymSet) => (
        <EuiButtonIcon
          iconType="trash"
          color="danger"
          aria-label="Delete set"
          onClick={() => handleDelete(item.id)}
        />
      ),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l"><h1>Synonyms</h1></EuiTitle>
          <EuiText color="subdued">
            <p>Manage synonym sets to improve search relevance by expanding query terms.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowModal(true)}>
            Create synonym set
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
          items={sets}
          columns={columns as any}
          noItemsMessage="No synonym sets found."
        />
      </EuiPanel>

      {showModal && (
        <EuiModal onClose={() => setShowModal(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Synonym Set</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Set ID">
              <EuiFieldText
                value={newSetId}
                onChange={(e) => setNewSetId(e.target.value)}
                placeholder="my-synonyms"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow
              label="Synonym rules"
              helpText="One rule per line. Comma-separated terms (equivalent) or use => for directed."
            >
              <EuiTextArea
                rows={6}
                value={newSynonyms}
                onChange={(e) => setNewSynonyms(e.target.value)}
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowModal(false)}>Cancel</EuiButton>
            <EuiButton fill isLoading={saving} onClick={handleCreate} disabled={!newSetId}>
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

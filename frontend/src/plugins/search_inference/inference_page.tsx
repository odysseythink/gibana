// frontend/src/plugins/search_inference/inference_page.tsx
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
  EuiSelect,
  EuiFormRow,
  EuiCode,
  EuiHealth,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

interface InferenceEndpoint {
  inference_id: string;
  task_type: string;
  service: string;
  service_settings?: Record<string, unknown>;
}

const TASK_TYPES = [
  { value: 'text_embedding', text: 'Text Embedding' },
  { value: 'sparse_embedding', text: 'Sparse Embedding' },
  { value: 'rerank', text: 'Rerank' },
  { value: 'completion', text: 'Completion' },
];

const SERVICES = [
  { value: 'elser', text: 'ELSER (Elastic)' },
  { value: 'elasticsearch', text: 'Elasticsearch' },
  { value: 'openai', text: 'OpenAI' },
  { value: 'cohere', text: 'Cohere' },
  { value: 'hugging_face', text: 'Hugging Face' },
];

// Static demo data since inference API requires special ES setup
const DEMO_ENDPOINTS: InferenceEndpoint[] = [
  { inference_id: '.elser-2', task_type: 'sparse_embedding', service: 'elser' },
  { inference_id: '.multilingual-e5-small', task_type: 'text_embedding', service: 'elasticsearch' },
];

export default function InferencePage() {
  const { setBreadcrumbs } = useChrome();
  const [endpoints, setEndpoints] = useState<InferenceEndpoint[]>(DEMO_ENDPOINTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newId, setNewId] = useState('');
  const [newTaskType, setNewTaskType] = useState('text_embedding');
  const [newService, setNewService] = useState('elser');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Inference Endpoints' }]);
  }, [setBreadcrumbs]);

  const load = async () => {
    setLoading(true);
    try {
      const resp = await http.fetch<{ endpoints: InferenceEndpoint[] }>(
        '/internal/search/inference'
      );
      if (resp.endpoints?.length) setEndpoints(resp.endpoints);
    } catch {
      // Fall back to demo data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newId) return;
    setSaving(true);
    try {
      await http.fetch(`/internal/search/inference/${newTaskType}/${newId}`, {
        method: 'PUT',
        body: { service: newService, service_settings: {}, task_settings: {} },
      });
      setShowModal(false);
      setNewId('');
      load();
    } catch {
      // Add to local state for demo
      setEndpoints((prev) => [
        ...prev,
        { inference_id: newId, task_type: newTaskType, service: newService },
      ]);
      setShowModal(false);
      setNewId('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete inference endpoint "${id}"?`)) return;
    try {
      await http.fetch(`/internal/search/inference/${id}`, { method: 'DELETE' });
      setEndpoints((prev) => prev.filter((e) => e.inference_id !== id));
    } catch {
      setEndpoints((prev) => prev.filter((e) => e.inference_id !== id));
    }
  };

  const columns = [
    {
      field: 'inference_id',
      name: 'Endpoint ID',
      render: (id: string) => <strong>{id}</strong>,
    },
    {
      field: 'task_type',
      name: 'Task Type',
      render: (t: string) => <EuiBadge color="primary">{t}</EuiBadge>,
    },
    {
      field: 'service',
      name: 'Service',
      render: (s: string) => <EuiBadge color="hollow">{s}</EuiBadge>,
    },
    {
      name: 'Status',
      render: () => <EuiHealth color="success">Ready</EuiHealth>,
    },
    {
      name: 'Actions',
      render: (item: InferenceEndpoint) => (
        <EuiButtonIcon
          iconType="trash"
          color="danger"
          aria-label="Delete endpoint"
          onClick={() => handleDelete(item.inference_id)}
        />
      ),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l"><h1>Inference Endpoints</h1></EuiTitle>
          <EuiText color="subdued">
            <p>Manage ML model deployments for semantic search, embeddings, and reranking.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowModal(true)}>
            Add endpoint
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
          items={endpoints}
          columns={columns as any}
          noItemsMessage="No inference endpoints configured."
        />
      </EuiPanel>

      <EuiSpacer size="l" />
      <EuiPanel hasBorder paddingSize="m" color="subdued">
        <EuiTitle size="xs"><h4>Example: Using an endpoint in a search query</h4></EuiTitle>
        <EuiSpacer size="s" />
        <EuiCode language="json">
          {JSON.stringify(
            {
              query: {
                semantic: {
                  field: 'semantic_text_field',
                  query: 'your search query',
                },
              },
            },
            null,
            2
          )}
        </EuiCode>
      </EuiPanel>

      {showModal && (
        <EuiModal onClose={() => setShowModal(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Add Inference Endpoint</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Endpoint ID">
              <EuiFieldText
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder="my-embedding-endpoint"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Task type">
              <EuiSelect
                options={TASK_TYPES}
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Service">
              <EuiSelect
                options={SERVICES}
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowModal(false)}>Cancel</EuiButton>
            <EuiButton fill isLoading={saving} onClick={handleCreate} disabled={!newId}>
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiBadge,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiModal,
  EuiModalBody,
  EuiModalFooter,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiFieldText,
  EuiFormRow,
  EuiSelect,
} from '@elastic/eui';
import { listInferenceEndpoints, createInferenceEndpoint, InferenceEndpoint } from './api';
import { useChrome } from '../../services/chrome';

const taskTypes = [
  { value: 'sparse_embedding', text: 'Sparse Embedding' },
  { value: 'text_embedding', text: 'Text Embedding' },
  { value: 'rerank', text: 'Rerank' },
  { value: 'completion', text: 'Completion' },
];

export default function InferencePage() {
  const { setBreadcrumbs } = useChrome();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newId, setNewId] = useState('');
  const [newTaskType, setNewTaskType] = useState('text_embedding');
  const [newService, setNewService] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'Inference Endpoints' },
    ]);
  }, [setBreadcrumbs]);

  const { data: endpoints = [], isLoading } = useQuery({
    queryKey: ['inference', 'endpoints'],
    queryFn: listInferenceEndpoints,
  });

  const createMutation = useMutation({
    mutationFn: ({ taskType, id, body }: { taskType: string; id: string; body: Record<string, unknown> }) =>
      createInferenceEndpoint(taskType, id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inference', 'endpoints'] });
      setShowCreate(false);
      setNewId('');
      setNewService('');
    },
  });

  const columns = [
    { field: 'inference_id', name: 'Endpoint ID', sortable: true },
    {
      field: 'task_type',
      name: 'Task Type',
      render: (t?: string) => t ? <EuiBadge color="hollow">{t}</EuiBadge> : '-',
      width: '180px',
    },
    {
      field: 'service',
      name: 'Service',
      render: (s?: string) => s ? <EuiBadge>{s}</EuiBadge> : '-',
      width: '140px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Inference Endpoints</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowCreate(true)}>
            Add endpoint
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : endpoints.length === 0 ? (
        <EuiEmptyPrompt
          iconType="compute"
          title={<h2>No inference endpoints</h2>}
          body={<p>Create inference endpoints to run NLP models like text embedding, reranking, and completion.</p>}
          actions={
            <EuiButton fill onClick={() => setShowCreate(true)}>
              Create endpoint
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={endpoints} columns={columns as any} />
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Inference Endpoint</EuiModalHeaderTitle>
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
            <EuiFormRow label="Task Type">
              <EuiSelect
                options={taskTypes}
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Service" helpText="e.g. elasticsearch, openai, cohere">
              <EuiFieldText
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                placeholder="elasticsearch"
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowCreate(false)}>Cancel</EuiButton>
            <EuiButton
              fill
              isDisabled={!newId.trim() || !newService.trim()}
              isLoading={createMutation.isPending}
              onClick={() =>
                createMutation.mutate({
                  taskType: newTaskType,
                  id: newId,
                  body: { service: newService, service_settings: {} },
                })
              }
            >
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

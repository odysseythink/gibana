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
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
  EuiModal,
  EuiModalBody,
  EuiModalFooter,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiFieldText,
  EuiFormRow,
  EuiTextArea,
} from '@elastic/eui';
import { listAnomalyDetectors, openAnomalyDetector, closeAnomalyDetector, createAnomalyDetector, AnomalyDetector } from './api';
import { useChrome } from '../../services/chrome';

export default function AnomalyDetectionPage() {
  const { setBreadcrumbs } = useChrome();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newJobId, setNewJobId] = useState('');
  const [newDescription, setNewDescription] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'Anomaly Detection' },
    ]);
  }, [setBreadcrumbs]);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['ml', 'anomaly_detectors'],
    queryFn: listAnomalyDetectors,
  });

  const openMutation = useMutation({
    mutationFn: openAnomalyDetector,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ml', 'anomaly_detectors'] }),
  });

  const closeMutation = useMutation({
    mutationFn: closeAnomalyDetector,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ml', 'anomaly_detectors'] }),
  });

  const createMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      createAnomalyDetector(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ml', 'anomaly_detectors'] });
      setShowCreate(false);
      setNewJobId('');
      setNewDescription('');
    },
  });

  const stateColor = (state?: string) => {
    if (state === 'opened') return 'success';
    if (state === 'closed') return 'default';
    return 'warning';
  };

  const columns = [
    { field: 'job_id', name: 'Job ID', sortable: true },
    { field: 'description', name: 'Description', render: (v?: string) => v || '-' },
    {
      field: 'state',
      name: 'State',
      render: (state?: string) => (
        <EuiBadge color={stateColor(state)}>{state ?? 'unknown'}</EuiBadge>
      ),
      width: '120px',
    },
    {
      name: 'Actions',
      render: (job: AnomalyDetector) => (
        <EuiFlexGroup gutterSize="s" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiButtonIcon
              iconType="play"
              aria-label="Open job"
              isDisabled={job.state === 'opened'}
              onClick={() => openMutation.mutate(job.job_id)}
            />
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonIcon
              iconType="stop"
              aria-label="Close job"
              isDisabled={job.state !== 'opened'}
              onClick={() => closeMutation.mutate(job.job_id)}
            />
          </EuiFlexItem>
        </EuiFlexGroup>
      ),
      width: '100px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Anomaly Detection Jobs</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowCreate(true)}>
            Create job
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : jobs.length === 0 ? (
        <EuiEmptyPrompt
          iconType="machineLearningApp"
          title={<h2>No anomaly detection jobs</h2>}
          body={<p>Create a job to start detecting anomalies in your data.</p>}
          actions={
            <EuiButton fill onClick={() => setShowCreate(true)}>
              Create your first job
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={jobs} columns={columns as any} />
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Anomaly Detection Job</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Job ID" helpText="Unique identifier for the job">
              <EuiFieldText
                value={newJobId}
                onChange={(e) => setNewJobId(e.target.value)}
                placeholder="my-anomaly-job"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Description">
              <EuiTextArea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Optional description"
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowCreate(false)}>Cancel</EuiButton>
            <EuiButton
              fill
              isDisabled={!newJobId.trim()}
              isLoading={createMutation.isPending}
              onClick={() =>
                createMutation.mutate({
                  id: newJobId,
                  body: {
                    description: newDescription,
                    analysis_config: {
                      bucket_span: '15m',
                      detectors: [{ function: 'count' }],
                    },
                    data_description: { time_field: '@timestamp' },
                  },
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

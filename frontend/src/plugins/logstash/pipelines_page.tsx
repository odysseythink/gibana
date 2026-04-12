// frontend/src/plugins/logstash/pipelines_page.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiButton,
  EuiButtonEmpty,
  EuiConfirmModal,
  EuiEmptyPrompt,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiFlyoutHeader,
  EuiForm,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTextArea,
  EuiTitle,
} from '@elastic/eui';
import { listPipelines, putPipeline, deletePipeline } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function PipelinesPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [showEditor, setShowEditor] = useState(false);
  const [pipelineId, setPipelineId] = useState('');
  const [pipelineConfig, setPipelineConfig] = useState('input { stdin {} }\noutput { stdout {} }');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Logstash Pipelines' },
    ]);
  }, [setBreadcrumbs]);

  const { data: pipelinesData, isLoading } = useQuery({
    queryKey: ['logstash-pipelines'],
    queryFn: listPipelines,
  });

  const pipelines = pipelinesData?.pipelines
    ? Object.entries(pipelinesData.pipelines).map(([id, v]: [string, any]) => ({
        id,
        pipeline: v?.pipeline ?? '',
        description: v?.pipeline_metadata?.description ?? '',
      }))
    : [];

  const saveMutation = useMutation({
    mutationFn: () => putPipeline(pipelineId, { pipeline: pipelineConfig }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logstash-pipelines'] });
      toasts.addSuccess('Pipeline saved');
      setShowEditor(false);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePipeline(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logstash-pipelines'] });
      toasts.addSuccess('Pipeline deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Logstash Pipelines</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            fill
            iconType="plus"
            onClick={() => { setPipelineId(''); setPipelineConfig('input { stdin {} }\noutput { stdout {} }'); setShowEditor(true); }}
          >
            Create pipeline
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : pipelines.length === 0 ? (
        <EuiEmptyPrompt
          iconType="logstashApp"
          title={<h2>No pipelines</h2>}
          body={<p>Create a Logstash pipeline to start processing data.</p>}
          actions={
            <EuiButton fill onClick={() => setShowEditor(true)}>
              Create pipeline
            </EuiButton>
          }
        />
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '8px' }}>Pipeline ID</th>
              <th style={{ textAlign: 'left', padding: '8px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pipelines.map((p) => (
              <tr key={p.id}>
                <td style={{ padding: '8px' }}><code>{p.id}</code></td>
                <td style={{ padding: '8px' }}>
                  <EuiFlexGroup gutterSize="s">
                    <EuiFlexItem grow={false}>
                      <EuiButtonEmpty
                        size="s"
                        iconType="pencil"
                        onClick={() => {
                          setPipelineId(p.id);
                          setPipelineConfig(p.pipeline);
                          setShowEditor(true);
                        }}
                      >
                        Edit
                      </EuiButtonEmpty>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButtonEmpty
                        size="s"
                        iconType="trash"
                        color="danger"
                        onClick={() => setDeleteId(p.id)}
                      >
                        Delete
                      </EuiButtonEmpty>
                    </EuiFlexItem>
                  </EuiFlexGroup>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showEditor && (
        <EuiFlyout onClose={() => setShowEditor(false)} size="m" aria-labelledby="pipelineEditorTitle">
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s"><h2 id="pipelineEditorTitle">Pipeline Editor</h2></EuiTitle>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <EuiForm>
              <EuiFormRow label="Pipeline ID" fullWidth>
                <EuiFieldText
                  value={pipelineId}
                  onChange={(e) => setPipelineId(e.target.value)}
                  placeholder="my-pipeline"
                  fullWidth
                />
              </EuiFormRow>
              <EuiFormRow label="Pipeline configuration" fullWidth>
                <EuiTextArea
                  value={pipelineConfig}
                  onChange={(e) => setPipelineConfig(e.target.value)}
                  rows={16}
                  fullWidth
                  style={{ fontFamily: 'monospace', fontSize: 12 }}
                />
              </EuiFormRow>
            </EuiForm>
          </EuiFlyoutBody>
          <EuiFlyoutFooter>
            <EuiFlexGroup justifyContent="spaceBetween">
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty onClick={() => setShowEditor(false)}>Cancel</EuiButtonEmpty>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButton fill onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending}>
                  Save pipeline
                </EuiButton>
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiFlyoutFooter>
        </EuiFlyout>
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete pipeline?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId!)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>Delete pipeline <code>{deleteId}</code>? This cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiBadge,
} from '@elastic/eui';
import { listPipelines, deletePipeline, Pipeline } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { PipelineEditor } from './PipelineEditor';

export default function PipelineListPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [editPipeline, setEditPipeline] = useState<Pipeline | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Ingest Pipelines' },
    ]);
  }, [setBreadcrumbs]);

  const { data: pipelines = [], isLoading, error } = useQuery({
    queryKey: ['ingest_pipelines'],
    queryFn: listPipelines,
  });

  const deleteMutation = useMutation({
    mutationFn: deletePipeline,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingest_pipelines'] });
      toasts.addSuccess(`Pipeline ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete pipeline' });
    },
  });

  const columns: Array<EuiBasicTableColumn<Pipeline>> = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Pipeline) => (
        <a onClick={() => setEditPipeline(item)}>{name}</a>
      ),
    },
    {
      field: 'description',
      name: 'Description',
      render: (desc: string) => desc || '-',
    },
    {
      field: 'processors',
      name: 'Processors',
      render: (procs: Array<Record<string, any>>) => (
        <EuiBadge>{procs?.length ?? 0}</EuiBadge>
      ),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit this pipeline',
          icon: 'pencil',
          type: 'icon',
          onClick: (item: Pipeline) => setEditPipeline(item),
        },
        {
          name: 'Delete',
          description: 'Delete this pipeline',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: Pipeline) => setDeleteName(item.name),
        },
      ],
    },
  ];

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }
  if (error) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut title="Could not load pipelines" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Ingest Pipelines</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreateOpen(true)}>
            Create pipeline
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {pipelines.length === 0 ? (
        <EuiEmptyPrompt
          iconType="pipelineApp"
          title={<h2>No ingest pipelines</h2>}
          body={<p>Create a pipeline to transform documents before indexing.</p>}
          actions={
            <EuiButton fill onClick={() => setCreateOpen(true)}>
              Create pipeline
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={pipelines} columns={columns} />
      )}

      {(editPipeline || createOpen) && (
        <PipelineEditor
          pipeline={editPipeline ?? undefined}
          onClose={() => {
            setEditPipeline(null);
            setCreateOpen(false);
          }}
          onSuccess={() => {
            setEditPipeline(null);
            setCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: ['ingest_pipelines'] });
            toasts.addSuccess('Pipeline saved');
          }}
        />
      )}

      {deleteName && (
        <EuiConfirmModal
          title={`Delete ${deleteName}?`}
          onCancel={() => setDeleteName(null)}
          onConfirm={() => deleteMutation.mutate(deleteName)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will permanently delete the pipeline.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

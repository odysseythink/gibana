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
import { listJobs, deleteJob, startJob, stopJob } from './service';
import type { RollupJob } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { RollupEditor } from './rollup_editor';

export default function RollupList() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Rollup Jobs' },
    ]);
  }, [setBreadcrumbs]);

  const { data: jobs = [], isLoading, error } = useQuery({
    queryKey: ['rollup-jobs'],
    queryFn: listJobs,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rollup-jobs'] });
      toasts.addSuccess(`Rollup job ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete rollup job' });
    },
  });

  const startMutation = useMutation({
    mutationFn: startJob,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['rollup-jobs'] });
      toasts.addSuccess(`Rollup job ${id} started`);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to start rollup job' });
    },
  });

  const stopMutation = useMutation({
    mutationFn: stopJob,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['rollup-jobs'] });
      toasts.addSuccess(`Rollup job ${id} stopped`);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to stop rollup job' });
    },
  });

  const getJobState = (job: RollupJob): string => {
    return job.status?.job_state ?? 'unknown';
  };

  const getIndexPattern = (job: RollupJob): string => {
    const cfg = job.config as Record<string, unknown> | undefined;
    return (cfg?.index_pattern as string) ?? '-';
  };

  const getRollupIndex = (job: RollupJob): string => {
    const cfg = job.config as Record<string, unknown> | undefined;
    return (cfg?.rollup_index as string) ?? '-';
  };

  const columns: Array<EuiBasicTableColumn<RollupJob>> = [
    { field: 'id', name: 'ID' },
    {
      name: 'Index Pattern',
      render: (job: RollupJob) => getIndexPattern(job),
    },
    {
      name: 'Rollup Index',
      render: (job: RollupJob) => getRollupIndex(job),
    },
    {
      name: 'State',
      render: (job: RollupJob) => {
        const state = getJobState(job);
        const color = state === 'started' ? 'success' : state === 'stopped' ? 'default' : 'warning';
        return <EuiBadge color={color}>{state}</EuiBadge>;
      },
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Start',
          description: 'Start this rollup job',
          icon: 'play',
          type: 'icon',
          onClick: (item: RollupJob) => startMutation.mutate(item.id),
        },
        {
          name: 'Stop',
          description: 'Stop this rollup job',
          icon: 'stop',
          type: 'icon',
          onClick: (item: RollupJob) => stopMutation.mutate(item.id),
        },
        {
          name: 'Delete',
          description: 'Delete this rollup job',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: RollupJob) => setDeleteName(item.id),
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
        <EuiCallOut title="Could not load rollup jobs" color="danger" iconType="alert">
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
            <h1>Rollup Jobs</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreateOpen(true)}>
            Create rollup job
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {jobs.length === 0 ? (
        <EuiEmptyPrompt
          iconType="visualizeApp"
          title={<h2>No rollup jobs yet</h2>}
          body={<p>Create a rollup job to summarize and store historical data.</p>}
          actions={
            <EuiButton fill onClick={() => setCreateOpen(true)}>
              Create rollup job
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={jobs} columns={columns} />
      )}

      {createOpen && (
        <RollupEditor
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            setCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: ['rollup-jobs'] });
            toasts.addSuccess('Rollup job created');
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
          <p>This will permanently delete the rollup job.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

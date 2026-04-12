// frontend/src/plugins/security_solution/timelines_page.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiConfirmModal,
  EuiText,
  EuiIcon,
} from '@elastic/eui';
import { listTimelines, deleteTimeline, Timeline } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function TimelinesPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Timelines' }]);
  }, [setBreadcrumbs]);

  const { data: timelines = [], isLoading } = useQuery({
    queryKey: ['siem-timelines'],
    queryFn: listTimelines,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTimeline,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siem-timelines'] });
      toasts.addSuccess('Timeline deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'title',
      name: 'Title',
      render: (title: string, item: Timeline) => (
        <EuiFlexGroup alignItems="center" gutterSize="s">
          <EuiFlexItem grow={false}>
            <EuiIcon type="timeline" />
          </EuiFlexItem>
          <EuiFlexItem>
            <a
              onClick={() => navigate(`/app/security/timelines/${item.id}`)}
              style={{ cursor: 'pointer' }}
            >
              {title}
            </a>
          </EuiFlexItem>
        </EuiFlexGroup>
      ),
    },
    {
      field: 'description',
      name: 'Description',
      render: (d: string) => d || '-',
    },
    {
      field: 'created_by',
      name: 'Created by',
      width: '120px',
      render: (c: string) => c || '-',
    },
    {
      field: 'updated_at',
      name: 'Last modified',
      width: '180px',
      render: (t: string) => (t ? new Date(t).toLocaleString() : '-'),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Open',
          description: 'Open timeline',
          icon: 'arrowRight',
          type: 'icon' as const,
          onClick: (item: Timeline) => navigate(`/app/security/timelines/${item.id}`),
        },
        {
          name: 'Delete',
          description: 'Delete timeline',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Timeline) => setDeleteId(item.id),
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

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Timelines</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/security/timelines/create')}>
            Create timeline
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {timelines.length === 0 ? (
        <EuiEmptyPrompt
          iconType="timeline"
          title={<h2>No timelines</h2>}
          body={
            <EuiText>
              <p>Timelines let you investigate security events in chronological order.</p>
            </EuiText>
          }
          actions={
            <EuiButton fill onClick={() => navigate('/app/security/timelines/create')}>
              Create timeline
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={timelines} columns={columns as any} rowHeader="title" />
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete timeline?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <EuiText size="s">
            <p>This timeline and all its notes will be permanently deleted.</p>
          </EuiText>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

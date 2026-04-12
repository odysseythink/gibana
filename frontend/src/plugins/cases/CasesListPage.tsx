// frontend/src/plugins/cases/CasesListPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiBadge,
  EuiHealth,
  EuiText,
} from '@elastic/eui';
import { listCases, deleteCase, Case, CaseStatus, Severity } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const STATUS_COLOR: Record<CaseStatus, 'success' | 'warning' | 'subdued'> = {
  'open': 'warning',
  'in-progress': 'success',
  'closed': 'subdued',
};

const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'hollow',
  medium: 'primary',
  high: 'warning',
  critical: 'danger',
};

export default function CasesListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Cases' }]);
  }, [setBreadcrumbs]);

  const { data: cases = [], isLoading } = useQuery({
    queryKey: ['cases'],
    queryFn: listCases,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCase,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      toasts.addSuccess('Case deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'title',
      name: 'Title',
      render: (title: string, item: Case) => (
        <a onClick={() => navigate(`/app/cases/${item.id}`)} style={{ cursor: 'pointer' }}>{title}</a>
      ),
    },
    {
      field: 'status',
      name: 'Status',
      render: (s: CaseStatus) => <EuiHealth color={STATUS_COLOR[s] || 'subdued'}>{s}</EuiHealth>,
      width: '130px',
    },
    {
      field: 'severity',
      name: 'Severity',
      render: (s: Severity) => <EuiBadge color={SEVERITY_COLOR[s] || 'hollow'}>{s}</EuiBadge>,
      width: '100px',
    },
    {
      field: 'createdBy',
      name: 'Author',
      render: (b: string) => b || '-',
      width: '120px',
    },
    {
      field: 'updatedAt',
      name: 'Updated',
      render: (t: string) => new Date(t).toLocaleString(),
      width: '180px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this case',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Case) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Cases</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/cases/edit/new')}>
            Create case
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {cases.length === 0 ? (
        <EuiEmptyPrompt
          iconType="casesApp"
          title={<h2>No cases yet</h2>}
          body={<p>Track incidents, investigations, and follow-ups in cases.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/cases/edit/new')}>Create case</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={cases} columns={columns as any} />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete case?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <EuiText size="s"><p>The case and all its comments will be permanently removed.</p></EuiText>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

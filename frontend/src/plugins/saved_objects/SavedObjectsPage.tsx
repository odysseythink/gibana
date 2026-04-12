import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiFieldSearch,
  EuiSelect,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiConfirmModal,
  EuiBadge,
} from '@elastic/eui';
import { findObjects, deleteObject, exportByType, SavedObject } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { ImportFlyout } from './ImportFlyout';

const TYPES = [
  { value: '', text: 'All types' },
  { value: 'index-pattern', text: 'Data views (index-pattern)' },
  { value: 'search', text: 'Saved searches' },
  { value: 'dashboard', text: 'Dashboards' },
  { value: 'visualization', text: 'Visualizations' },
  { value: 'config', text: 'Config' },
  { value: 'space', text: 'Spaces' },
];

export default function SavedObjectsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string } | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Saved Objects' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['savedObjects', type, search],
    queryFn: () => findObjects(type || undefined, search || undefined),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) => deleteObject(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedObjects'] });
      toasts.addSuccess('Deleted');
      setDeleteTarget(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const handleExport = async () => {
    try {
      const ndjson = await exportByType(type || 'index-pattern');
      const blob = new Blob([ndjson], { type: 'application/x-ndjson' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export-${type || 'all'}-${Date.now()}.ndjson`;
      a.click();
      URL.revokeObjectURL(url);
      toasts.addSuccess('Export started');
    } catch (err: any) {
      toasts.addError(err, { title: 'Export failed' });
    }
  };

  const columns = [
    {
      field: 'type',
      name: 'Type',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
      width: '140px',
    },
    {
      field: 'attributes',
      name: 'Title',
      render: (attrs: Record<string, any>) => attrs?.title || attrs?.name || '(untitled)',
    },
    {
      field: 'id',
      name: 'ID',
      width: '280px',
      render: (id: string) => <code style={{ fontSize: 11 }}>{id.slice(0, 20)}...</code>,
    },
    {
      field: 'updated_at',
      name: 'Updated',
      width: '180px',
      render: (t: string) => t ? new Date(t).toLocaleString() : '-',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this saved object',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: SavedObject) => setDeleteTarget({ type: item.type, id: item.id }),
        },
      ],
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Saved Objects</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiButton iconType="exportAction" onClick={handleExport}>Export</EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton iconType="importAction" onClick={() => setImportOpen(true)}>Import</EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem grow={false} style={{ width: 240 }}>
          <EuiSelect options={TYPES} value={type} onChange={e => setType(e.target.value)} />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFieldSearch
            placeholder="Search saved objects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            isClearable
          />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiBasicTable
        items={data?.saved_objects || []}
        columns={columns as any}
        loading={isLoading}
      />

      {deleteTarget && (
        <EuiConfirmModal
          title="Delete saved object?"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(deleteTarget)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>Type: <code>{deleteTarget.type}</code></p>
          <p>ID: <code>{deleteTarget.id}</code></p>
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}

      {importOpen && (
        <ImportFlyout
          onClose={() => setImportOpen(false)}
          onSuccess={() => {
            setImportOpen(false);
            queryClient.invalidateQueries({ queryKey: ['savedObjects'] });
            toasts.addSuccess('Import complete');
          }}
        />
      )}
    </EuiPageTemplate.Section>
  );
}

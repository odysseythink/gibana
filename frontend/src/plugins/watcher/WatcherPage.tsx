// frontend/src/plugins/watcher/WatcherPage.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiButton,
  EuiCodeBlock,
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
import { listWatches, putWatch, deleteWatch, executeWatch, type Watch } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const defaultWatchJson = JSON.stringify({
  trigger: { schedule: { interval: '1m' } },
  input: { simple: { payload: { hello: 'world' } } },
  actions: { log_error: { logging: { text: 'Watch executed' } } },
}, null, 2);

export default function WatcherPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [showEditor, setShowEditor] = useState(false);
  const [watchId, setWatchId] = useState('');
  const [watchJson, setWatchJson] = useState(defaultWatchJson);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Watcher' },
    ]);
  }, [setBreadcrumbs]);

  const { data: watches = [], isLoading } = useQuery({
    queryKey: ['watches'],
    queryFn: listWatches,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = JSON.parse(watchJson);
      return putWatch(watchId, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      toasts.addSuccess('Watch saved');
      setShowEditor(false);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      toasts.addSuccess('Watch deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const executeMutation = useMutation({
    mutationFn: executeWatch,
    onSuccess: () => toasts.addSuccess('Watch executed'),
    onError: (err: Error) => toasts.addError(err, { title: 'Execute failed' }),
  });

  const columns = [
    {
      field: '_id',
      name: 'Watch ID',
      render: (id: string) => <code>{id}</code>,
    },
    {
      name: 'Status',
      render: (item: Watch) => {
        const state = (item.status as any)?.state?.active;
        return state === undefined ? '-' : state ? 'Active' : 'Inactive';
      },
      width: '100px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Execute',
          description: 'Execute watch now',
          icon: 'play',
          type: 'icon' as const,
          onClick: (item: Watch) => executeMutation.mutate(item._id),
        },
        {
          name: 'Delete',
          description: 'Delete watch',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Watch) => setDeleteId(item._id),
        },
      ],
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Watcher</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => { setWatchId(''); setWatchJson(defaultWatchJson); setShowEditor(true); }}>
            Create watch
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : watches.length === 0 ? (
        <EuiEmptyPrompt
          iconType="watchesApp"
          title={<h2>No watches</h2>}
          body={<p>Create an Elasticsearch Watcher watch to automate actions based on data conditions.</p>}
          actions={<EuiButton fill onClick={() => { setWatchId(''); setWatchJson(defaultWatchJson); setShowEditor(true); }}>Create watch</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={watches} columns={columns as any} rowHeader="_id" />
      )}

      {showEditor && (
        <EuiFlyout onClose={() => setShowEditor(false)} size="m" aria-labelledby="watchEditorTitle">
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s"><h2 id="watchEditorTitle">Watch editor</h2></EuiTitle>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <EuiForm>
              <EuiFormRow label="Watch ID" fullWidth>
                <EuiFieldText
                  value={watchId}
                  onChange={(e) => setWatchId(e.target.value)}
                  placeholder="my-watch"
                  fullWidth
                />
              </EuiFormRow>
              <EuiFormRow label="Watch definition (JSON)" fullWidth>
                <EuiTextArea
                  value={watchJson}
                  onChange={(e) => setWatchJson(e.target.value)}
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
                <EuiButton onClick={() => setShowEditor(false)}>Cancel</EuiButton>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButton fill onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending}>
                  Save watch
                </EuiButton>
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiFlyoutFooter>
        </EuiFlyout>
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete watch?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId!)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>Delete watch <code>{deleteId}</code>? This cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

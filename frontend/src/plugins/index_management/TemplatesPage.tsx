import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiEmptyPrompt,
  EuiConfirmModal,
  EuiTabs,
  EuiTab,
  EuiCallOut,
  EuiLoadingSpinner,
} from '@elastic/eui';
import { useNavigate } from 'react-router-dom';
import { listTemplates, deleteTemplate, Template } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { TemplateEditor } from './TemplateEditor';

export default function TemplatesPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Template | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Index Management', href: '/app/management/data/index_management' },
      { text: 'Templates' },
    ]);
  }, [setBreadcrumbs]);

  const { data: templates = [], isLoading, error } = useQuery({
    queryKey: ['templates'],
    queryFn: listTemplates,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      toasts.addSuccess(`Template ${deleteName} deleted`);
      setDeleteName(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns: Array<EuiBasicTableColumn<Template>> = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Template) => <a onClick={() => setEditing(item)}>{name}</a>,
    },
    {
      field: 'index_patterns',
      name: 'Index patterns',
      render: (patterns: string[]) => (patterns || []).join(', '),
    },
    { field: 'order', name: 'Order' },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete this template',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: Template) => setDeleteName(item.name),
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
        <EuiCallOut title="Could not load templates" color="danger">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTabs>
        <EuiTab onClick={() => navigate('/app/management/data/index_management')}>Indices</EuiTab>
        <EuiTab isSelected>Templates</EuiTab>
      </EuiTabs>
      <EuiSpacer />
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Index templates</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => setCreating(true)}>
            Create template
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {templates.length === 0 ? (
        <EuiEmptyPrompt
          iconType="indexSettings"
          title={<h2>No templates yet</h2>}
          body={
            <p>
              Create an index template to apply settings and mappings to new indices
              automatically.
            </p>
          }
          actions={
            <EuiButton fill onClick={() => setCreating(true)}>
              Create template
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={templates} columns={columns} />
      )}

      {(editing || creating) && (
        <TemplateEditor
          initial={editing}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSuccess={() => {
            setEditing(null);
            setCreating(false);
            queryClient.invalidateQueries({ queryKey: ['templates'] });
            toasts.addSuccess('Template saved');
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
          <p>This template will be removed. Existing indices are not affected.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

// frontend/src/plugins/lists/lists_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiButton,
  EuiBasicTable,
  EuiBadge,
  EuiEmptyPrompt,
  EuiText,
  EuiHorizontalRule,
  EuiModal,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiModalBody,
  EuiModalFooter,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiTextArea,
  EuiButtonEmpty,
  EuiConfirmModal,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

type ListType = 'ip' | 'keyword' | 'text';

interface ValueList {
  id: string;
  name: string;
  type: ListType;
  description?: string;
  count: number;
  created_at: string;
  updated_at: string;
}

const INITIAL_LISTS: ValueList[] = [
  { id: '1', name: 'trusted-ips', type: 'ip', description: 'Known safe IP addresses', count: 45, created_at: new Date(Date.now() - 86400000 * 30).toISOString(), updated_at: new Date(Date.now() - 86400000).toISOString() },
  { id: '2', name: 'malicious-domains', type: 'keyword', description: 'Known bad domains from threat intel', count: 1243, created_at: new Date(Date.now() - 86400000 * 14).toISOString(), updated_at: new Date(Date.now() - 3600000).toISOString() },
  { id: '3', name: 'file-hashes-malware', type: 'text', description: 'SHA256 hashes of known malware samples', count: 892, created_at: new Date(Date.now() - 86400000 * 7).toISOString(), updated_at: new Date(Date.now() - 7200000).toISOString() },
];

const TYPE_OPTIONS = [
  { value: 'ip', text: 'IP Address' },
  { value: 'keyword', text: 'Keyword' },
  { value: 'text', text: 'Text' },
];

export default function ListsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const [lists, setLists] = useState<ValueList[]>(INITIAL_LISTS);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<{ name: string; type: ListType; description: string; values: string }>({
    name: '',
    type: 'ip',
    description: '',
    values: '',
  });

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Value Lists' }]);
  }, [setBreadcrumbs]);

  const handleCreate = () => {
    const valueCount = form.values.split('\n').filter((v) => v.trim()).length;
    const newList: ValueList = {
      id: Math.random().toString(36).slice(2),
      name: form.name,
      type: form.type,
      description: form.description,
      count: valueCount,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setLists((prev) => [...prev, newList]);
    toasts.addSuccess(`List "${form.name}" created with ${valueCount} entries`);
    setForm({ name: '', type: 'ip', description: '', values: '' });
    setShowCreate(false);
  };

  const handleDelete = (id: string) => {
    setLists((prev) => prev.filter((l) => l.id !== id));
    toasts.addSuccess('List deleted');
    setDeleteId(null);
  };

  const columns = [
    {
      field: 'name',
      name: 'List Name',
      render: (n: string) => <strong>{n}</strong>,
    },
    {
      field: 'type',
      name: 'Type',
      width: '100px',
      render: (t: ListType) => (
        <EuiBadge color={t === 'ip' ? 'primary' : t === 'keyword' ? 'accent' : 'hollow'}>{t}</EuiBadge>
      ),
    },
    { field: 'description', name: 'Description', render: (d: string) => d || '-' },
    { field: 'count', name: 'Entries', width: '90px' },
    {
      field: 'updated_at',
      name: 'Last Updated',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete list',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: ValueList) => setDeleteId(item.id),
        },
      ],
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Value Lists</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => setShowCreate(true)}>
            Create list
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {lists.length === 0 ? (
        <EuiEmptyPrompt
          iconType="list"
          title={<h2>No value lists</h2>}
          body={
            <EuiText>
              <p>
                Value lists contain IP addresses, domain names, or hashes used in detection rule
                exceptions.
              </p>
            </EuiText>
          }
          actions={
            <EuiButton fill onClick={() => setShowCreate(true)}>
              Create list
            </EuiButton>
          }
        />
      ) : (
        <EuiPanel hasBorder paddingSize="l">
          <EuiHorizontalRule margin="xs" />
          <EuiBasicTable items={lists} columns={columns as any} rowHeader="name" />
        </EuiPanel>
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)} style={{ minWidth: 500 }}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Create Value List</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiForm>
              <EuiFormRow label="List name">
                <EuiFieldText
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. trusted-ips"
                />
              </EuiFormRow>
              <EuiFormRow label="Type">
                <EuiSelect
                  options={TYPE_OPTIONS}
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as ListType }))}
                />
              </EuiFormRow>
              <EuiFormRow label="Description">
                <EuiFieldText
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </EuiFormRow>
              <EuiFormRow label="Values (one per line)">
                <EuiTextArea
                  value={form.values}
                  onChange={(e) => setForm((p) => ({ ...p, values: e.target.value }))}
                  rows={8}
                  placeholder={
                    form.type === 'ip'
                      ? '192.168.1.1\n10.0.0.0/8\n...'
                      : form.type === 'keyword'
                      ? 'malicious-domain.com\nbad-domain.net\n...'
                      : 'abc123...\ndef456...\n...'
                  }
                  style={{ fontFamily: 'monospace' }}
                />
              </EuiFormRow>
            </EuiForm>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButtonEmpty onClick={() => setShowCreate(false)}>Cancel</EuiButtonEmpty>
            <EuiButton fill onClick={handleCreate} disabled={!form.name}>
              Create
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete value list?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <EuiText size="s">
            <p>This list and all its values will be permanently deleted. Any exceptions using this list will stop matching.</p>
          </EuiText>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}

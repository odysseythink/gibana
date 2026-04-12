// frontend/src/plugins/security_solution/exceptions_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiButton,
  EuiBasicTable,
  EuiFlexGroup,
  EuiFlexItem,
  EuiBadge,
  EuiEmptyPrompt,
  EuiText,
  EuiModal,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiModalBody,
  EuiModalFooter,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiButtonEmpty,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface ExceptionItem {
  id: string;
  name: string;
  description?: string;
  field: string;
  operator: string;
  value: string;
  created_at: string;
}

export default function ExceptionsPage() {
  const { setBreadcrumbs } = useChrome();
  const [showModal, setShowModal] = useState(false);
  const [items, setItems] = useState<ExceptionItem[]>([]);
  const [form, setForm] = useState({ name: '', field: '', operator: 'is', value: '' });

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Rule Exceptions' }]);
  }, [setBreadcrumbs]);

  const OPERATOR_OPTIONS = [
    { value: 'is', text: 'is' },
    { value: 'is not', text: 'is not' },
    { value: 'is one of', text: 'is one of' },
    { value: 'is not one of', text: 'is not one of' },
    { value: 'exists', text: 'exists' },
    { value: 'does not exist', text: 'does not exist' },
    { value: 'matches', text: 'matches' },
  ];

  const columns = [
    { field: 'name', name: 'Name' },
    { field: 'field', name: 'Field', width: '150px' },
    {
      field: 'operator',
      name: 'Operator',
      width: '130px',
      render: (op: string) => <EuiBadge color="hollow">{op}</EuiBadge>,
    },
    { field: 'value', name: 'Value' },
    {
      field: 'created_at',
      name: 'Created',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete exception',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: ExceptionItem) =>
            setItems((prev) => prev.filter((i) => i.id !== item.id)),
        },
      ],
    },
  ];

  const handleAdd = () => {
    const newItem: ExceptionItem = {
      id: Math.random().toString(36).slice(2),
      name: form.name,
      field: form.field,
      operator: form.operator,
      value: form.value,
      created_at: new Date().toISOString(),
    };
    setItems((prev) => [...prev, newItem]);
    setForm({ name: '', field: '', operator: 'is', value: '' });
    setShowModal(false);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Rule Exceptions</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => setShowModal(true)}>
            Add exception
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {items.length === 0 ? (
        <EuiEmptyPrompt
          iconType="securityApp"
          title={<h2>No exceptions</h2>}
          body={
            <EuiText>
              <p>
                Add exceptions to prevent detection rules from generating false positives for known
                safe activity.
              </p>
            </EuiText>
          }
          actions={
            <EuiButton fill onClick={() => setShowModal(true)}>
              Add exception
            </EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={items} columns={columns as any} rowHeader="name" />
      )}

      {showModal && (
        <EuiModal onClose={() => setShowModal(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Add Exception</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiForm>
              <EuiFormRow label="Exception name">
                <EuiFieldText
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Trusted admin host"
                />
              </EuiFormRow>
              <EuiFormRow label="Field">
                <EuiFieldText
                  value={form.field}
                  onChange={(e) => setForm((p) => ({ ...p, field: e.target.value }))}
                  placeholder="e.g. host.name"
                />
              </EuiFormRow>
              <EuiFormRow label="Operator">
                <EuiSelect
                  options={OPERATOR_OPTIONS}
                  value={form.operator}
                  onChange={(e) => setForm((p) => ({ ...p, operator: e.target.value }))}
                />
              </EuiFormRow>
              <EuiFormRow label="Value">
                <EuiFieldText
                  value={form.value}
                  onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                  placeholder="e.g. admin-workstation"
                />
              </EuiFormRow>
            </EuiForm>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButtonEmpty onClick={() => setShowModal(false)}>Cancel</EuiButtonEmpty>
            <EuiButton fill onClick={handleAdd} disabled={!form.name || !form.field}>
              Add
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}

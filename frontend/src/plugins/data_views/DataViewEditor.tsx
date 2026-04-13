// frontend/src/plugins/data_views/DataViewEditor.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiButton,
  EuiButtonEmpty,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { getDataView, createDataView, updateDataView, DataView } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function DataViewEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const isEditing = !!id;

  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [timeFieldName, setTimeFieldName] = useState('@timestamp');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Data Views', href: '/app/management/gibana/dataViews' },
      { text: isEditing ? 'Edit' : 'Create' },
    ]);
  }, [setBreadcrumbs, isEditing]);

  const { data: existing } = useQuery({
    queryKey: ['dataView', id],
    queryFn: () => getDataView(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setName(existing.name || '');
      setTimeFieldName(existing.timeFieldName || '@timestamp');
    }
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: (dv: DataView) => (isEditing ? updateDataView(id!, dv) : createDataView(dv)),
    onSuccess: () => {
      toasts.addSuccess(isEditing ? 'Data view updated' : 'Data view created');
      navigate('/app/management/gibana/dataViews');
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to save data view' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({ title, name, timeFieldName });
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle>
        <h1>{isEditing ? 'Edit data view' : 'Create data view'}</h1>
      </EuiTitle>
      <EuiSpacer />
      <EuiForm component="form" onSubmit={handleSubmit} style={{ maxWidth: 600 }}>
        <EuiFormRow label="Name" helpText="A friendly name for this data view">
          <EuiFieldText value={name} onChange={(e) => setName(e.target.value)} />
        </EuiFormRow>
        <EuiFormRow label="Index pattern" helpText="Use * as a wildcard (e.g., filebeat-*)">
          <EuiFieldText value={title} onChange={(e) => setTitle(e.target.value)} required />
        </EuiFormRow>
        <EuiFormRow label="Timestamp field">
          <EuiFieldText
            value={timeFieldName}
            onChange={(e) => setTimeFieldName(e.target.value)}
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup justifyContent="flexEnd">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={() => navigate('/app/management/gibana/dataViews')}>
              Cancel
            </EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton type="submit" fill isLoading={saveMutation.isPending}>
              Save data view
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

// frontend/src/plugins/cases/CaseEditorPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiSelect,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiComboBox,
} from '@elastic/eui';
import { getCase, createCase, updateCase, Case, CaseStatus, Severity } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function CaseEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [c, setC] = useState<Partial<Case>>({
    title: searchParams.get('title') || '',
    description: searchParams.get('description') || '',
    status: 'open',
    severity: (searchParams.get('severity') as Severity) || 'medium',
    tags: searchParams.get('tags')?.split(',').filter(Boolean) || [],
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Cases', href: '/app/cases' },
      { text: isNew ? 'Create case' : c.title || '(loading)' },
    ]);
  }, [setBreadcrumbs, isNew, c.title]);

  const { data: existing } = useQuery({
    queryKey: ['case', id],
    queryFn: () => getCase(id!),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) setC(existing);
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: async (data: Partial<Case>) => isNew ? createCase(data) : updateCase(id!, data),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      toasts.addSuccess('Case saved');
      navigate(`/app/cases/${saved.id}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSave = () => {
    if (!c.title?.trim()) { toasts.addWarning('Title is required'); return; }
    saveMutation.mutate(c);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>{isNew ? 'Create case' : 'Edit case'}</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}><EuiButtonEmpty onClick={() => navigate('/app/cases')}>Cancel</EuiButtonEmpty></EuiFlexItem>
            <EuiFlexItem grow={false}><EuiButton fill onClick={handleSave} isLoading={saveMutation.isPending}>Save</EuiButton></EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiForm style={{ maxWidth: 720 }}>
        <EuiFormRow label="Title">
          <EuiFieldText value={c.title || ''} onChange={e => setC(prev => ({ ...prev, title: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Description">
          <EuiTextArea
            value={c.description || ''}
            onChange={e => setC(prev => ({ ...prev, description: e.target.value }))}
            rows={6}
          />
        </EuiFormRow>
        <EuiFormRow label="Severity">
          <EuiSelect
            options={[
              { value: 'low', text: 'Low' },
              { value: 'medium', text: 'Medium' },
              { value: 'high', text: 'High' },
              { value: 'critical', text: 'Critical' },
            ]}
            value={c.severity || 'medium'}
            onChange={e => setC(prev => ({ ...prev, severity: e.target.value as Severity }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Status">
          <EuiSelect
            options={[
              { value: 'open', text: 'Open' },
              { value: 'in-progress', text: 'In progress' },
              { value: 'closed', text: 'Closed' },
            ]}
            value={c.status || 'open'}
            onChange={e => setC(prev => ({ ...prev, status: e.target.value as CaseStatus }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Tags">
          <EuiComboBox
            noSuggestions
            placeholder="Add tags (press Enter)"
            selectedOptions={(c.tags || []).map(t => ({ label: t }))}
            onCreateOption={(val: string) => setC(prev => ({ ...prev, tags: [...(prev.tags || []), val] }))}
            onChange={(opts: any) => setC(prev => ({ ...prev, tags: opts.map((o: any) => o.label) }))}
          />
        </EuiFormRow>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiSelect,
  EuiFieldNumber,
  EuiButton,
  EuiButtonEmpty,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
} from '@elastic/eui';
import { getSLO, createSLO, updateSLO } from './service';
import type { SLO, IndicatorType, BudgetingMethod, TimeWindowUnit } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const INDICATOR_OPTIONS = [
  { value: 'sli_custom', text: 'Custom SLI' },
  { value: 'sli_apm', text: 'APM Latency / Error Rate' },
];

const BUDGETING_OPTIONS = [
  { value: 'occurrences', text: 'Occurrences' },
  { value: 'timeslices', text: 'Timeslices' },
];

const WINDOW_UNIT_OPTIONS = [
  { value: 'd', text: 'Days' },
  { value: 'w', text: 'Weeks' },
  { value: 'M', text: 'Months' },
];

const DEFAULT_SLO: Omit<SLO, 'id'> = {
  name: '',
  description: '',
  indicatorType: 'sli_custom',
  target: 0.999,
  timeWindow: { duration: 30, unit: 'd' },
  budgetingMethod: 'occurrences',
};

export default function SLOEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id && id !== 'create');
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Omit<SLO, 'id'>>(DEFAULT_SLO);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'SLOs', href: '/app/observability/slos' },
      { text: isEdit ? 'Edit SLO' : 'Create SLO' },
    ]);
  }, [setBreadcrumbs, isEdit]);

  const { isLoading } = useQuery({
    queryKey: ['slos', id],
    queryFn: () => getSLO(id!),
    enabled: isEdit,
    onSuccess: (data: SLO) => {
      const { id: _id, sliValue: _s, burnRate: _b, status: _st, ...rest } = data;
      setForm(rest);
    },
  } as any);

  const saveMutation = useMutation({
    mutationFn: () => isEdit ? updateSLO(id!, form) : createSLO(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['slos'] });
      toasts.addSuccess(isEdit ? 'SLO updated' : 'SLO created');
      navigate('/app/observability/slos');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  if (isEdit && isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  const set = (key: keyof typeof form, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>{isEdit ? 'Edit SLO' : 'Create SLO'}</h1></EuiTitle>
      <EuiSpacer />
      <EuiForm style={{ maxWidth: 600 }}>
        <EuiFormRow label="Name" fullWidth>
          <EuiFieldText fullWidth value={form.name} onChange={(e) => set('name', e.target.value)} />
        </EuiFormRow>
        <EuiFormRow label="Description" fullWidth>
          <EuiTextArea fullWidth value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
        </EuiFormRow>
        <EuiFormRow label="Indicator Type" fullWidth>
          <EuiSelect
            fullWidth
            options={INDICATOR_OPTIONS}
            value={form.indicatorType}
            onChange={(e) => set('indicatorType', e.target.value as IndicatorType)}
          />
        </EuiFormRow>
        <EuiFormRow label="Target (%)" helpText="e.g. 99.9 for 99.9% SLO" fullWidth>
          <EuiFieldNumber
            fullWidth
            min={0}
            max={100}
            step={0.001}
            value={form.target * 100}
            onChange={(e) => set('target', parseFloat(e.target.value) / 100)}
          />
        </EuiFormRow>
        <EuiFormRow label="Time Window Duration" fullWidth>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem>
              <EuiFieldNumber
                min={1}
                value={form.timeWindow.duration}
                onChange={(e) => set('timeWindow', { ...form.timeWindow, duration: parseInt(e.target.value, 10) })}
              />
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiSelect
                options={WINDOW_UNIT_OPTIONS}
                value={form.timeWindow.unit}
                onChange={(e) => set('timeWindow', { ...form.timeWindow, unit: e.target.value as TimeWindowUnit })}
              />
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFormRow>
        <EuiFormRow label="Budgeting Method" fullWidth>
          <EuiSelect
            fullWidth
            options={BUDGETING_OPTIONS}
            value={form.budgetingMethod}
            onChange={(e) => set('budgetingMethod', e.target.value as BudgetingMethod)}
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup gutterSize="s">
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending} disabled={!form.name}>
              {isEdit ? 'Update' : 'Create'}
            </EuiButton>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={() => navigate('/app/observability/slos')}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

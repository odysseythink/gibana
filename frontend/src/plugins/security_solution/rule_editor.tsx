// frontend/src/plugins/security_solution/rule_editor.tsx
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
  EuiSwitch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiButton,
  EuiButtonEmpty,
  EuiSpacer,
  EuiPanel,
  EuiLoadingSpinner,
} from '@elastic/eui';
import { getRule, createRule, updateRule, DetectionRule, Severity, RuleType } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const SEVERITY_OPTIONS: Array<{ value: Severity; text: string }> = [
  { value: 'low', text: 'Low' },
  { value: 'medium', text: 'Medium' },
  { value: 'high', text: 'High' },
  { value: 'critical', text: 'Critical' },
];

const TYPE_OPTIONS: Array<{ value: RuleType; text: string }> = [
  { value: 'query', text: 'Custom Query (KQL)' },
  { value: 'eql', text: 'Event Correlation (EQL)' },
  { value: 'threshold', text: 'Threshold' },
];

const LANGUAGE_OPTIONS = [
  { value: 'kuery', text: 'KQL' },
  { value: 'lucene', text: 'Lucene' },
  { value: 'eql', text: 'EQL' },
];

const defaultRule: Partial<DetectionRule> = {
  name: '',
  description: '',
  enabled: true,
  type: 'query',
  query: '',
  language: 'kuery',
  severity: 'medium',
  risk_score: 50,
  interval: '5m',
  tags: [],
};

export default function RuleEditor() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id && id !== 'create');
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Partial<DetectionRule>>(defaultRule);
  const [tagsInput, setTagsInput] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Security' },
      { text: 'Detection Rules', href: '/app/security/rules' },
      { text: isEdit ? 'Edit Rule' : 'Create Rule' },
    ]);
  }, [setBreadcrumbs, isEdit]);

  const { isLoading } = useQuery({
    queryKey: ['siem-rule', id],
    queryFn: () => getRule(id!),
    enabled: isEdit,
    onSuccess: (data: DetectionRule) => {
      setForm(data);
      setTagsInput((data.tags || []).join(', '));
    },
  } as any);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = { ...form, tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean) };
      return isEdit ? updateRule(id!, payload) : createRule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siem-rules'] });
      toasts.addSuccess(isEdit ? 'Rule updated' : 'Rule created');
      navigate('/app/security/rules');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const set = (field: keyof DetectionRule, value: unknown) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  if (isEdit && isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle>
        <h1>{isEdit ? 'Edit Detection Rule' : 'Create Detection Rule'}</h1>
      </EuiTitle>
      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiForm>
          {/* Basic */}
          <EuiTitle size="s"><h3>About</h3></EuiTitle>
          <EuiSpacer size="m" />

          <EuiFormRow label="Rule name" isInvalid={!form.name} error="Name is required">
            <EuiFieldText
              value={form.name || ''}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Suspicious PowerShell Execution"
            />
          </EuiFormRow>

          <EuiFormRow label="Description">
            <EuiTextArea
              value={form.description || ''}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
            />
          </EuiFormRow>

          <EuiFormRow label="Tags (comma-separated)">
            <EuiFieldText
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. lateral movement, credential access"
            />
          </EuiFormRow>

          <EuiSpacer size="l" />
          <EuiTitle size="s"><h3>Detection</h3></EuiTitle>
          <EuiSpacer size="m" />

          <EuiFlexGroup>
            <EuiFlexItem>
              <EuiFormRow label="Rule type">
                <EuiSelect
                  options={TYPE_OPTIONS}
                  value={form.type || 'query'}
                  onChange={(e) => set('type', e.target.value)}
                />
              </EuiFormRow>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiFormRow label="Query language">
                <EuiSelect
                  options={LANGUAGE_OPTIONS}
                  value={form.language || 'kuery'}
                  onChange={(e) => set('language', e.target.value)}
                />
              </EuiFormRow>
            </EuiFlexItem>
          </EuiFlexGroup>

          <EuiFormRow label="Query">
            <EuiTextArea
              value={form.query || ''}
              onChange={(e) => set('query', e.target.value)}
              rows={4}
              placeholder="process.name: powershell.exe AND event.action: started"
              style={{ fontFamily: 'monospace' }}
            />
          </EuiFormRow>

          <EuiFormRow label="Index patterns (comma-separated)">
            <EuiFieldText
              value={(form.index || []).join(', ')}
              onChange={(e) =>
                set('index', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))
              }
              placeholder="e.g. logs-*, auditbeat-*"
            />
          </EuiFormRow>

          <EuiSpacer size="l" />
          <EuiTitle size="s"><h3>Severity &amp; Risk</h3></EuiTitle>
          <EuiSpacer size="m" />

          <EuiFlexGroup>
            <EuiFlexItem>
              <EuiFormRow label="Severity">
                <EuiSelect
                  options={SEVERITY_OPTIONS}
                  value={form.severity || 'medium'}
                  onChange={(e) => set('severity', e.target.value)}
                />
              </EuiFormRow>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiFormRow label="Risk score (0-100)">
                <EuiFieldNumber
                  value={form.risk_score ?? 50}
                  onChange={(e) => set('risk_score', parseInt(e.target.value, 10))}
                  min={0}
                  max={100}
                />
              </EuiFormRow>
            </EuiFlexItem>
          </EuiFlexGroup>

          <EuiSpacer size="l" />
          <EuiTitle size="s"><h3>Schedule</h3></EuiTitle>
          <EuiSpacer size="m" />

          <EuiFlexGroup>
            <EuiFlexItem>
              <EuiFormRow label="Runs every" helpText="e.g. 1m, 5m, 1h">
                <EuiFieldText
                  value={form.interval || '5m'}
                  onChange={(e) => set('interval', e.target.value)}
                  placeholder="5m"
                />
              </EuiFormRow>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiFormRow label="Enabled">
                <EuiSwitch
                  label="Rule is enabled"
                  checked={form.enabled ?? true}
                  onChange={(e) => set('enabled', e.target.checked)}
                />
              </EuiFormRow>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiForm>
      </EuiPanel>

      <EuiSpacer />
      <EuiFlexGroup>
        <EuiFlexItem grow={false}>
          <EuiButton
            fill
            isLoading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            disabled={!form.name}
          >
            {isEdit ? 'Update rule' : 'Create rule'}
          </EuiButton>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty onClick={() => navigate('/app/security/rules')}>Cancel</EuiButtonEmpty>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

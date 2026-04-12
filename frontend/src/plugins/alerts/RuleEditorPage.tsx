// frontend/src/plugins/alerts/RuleEditorPage.tsx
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
  EuiFieldNumber,
  EuiSelect,
  EuiSwitch,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiText,
  EuiCallOut,
  EuiPanel,
  EuiBadge,
} from '@elastic/eui';
import { getRule, createRule, updateRule, Rule, Comparator } from './service';
import { listDataViews } from '../data_views/service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const DEFAULT_WEBHOOK_BODY = `{
  "rule": "{{name}}",
  "count": {{count}},
  "threshold": {{threshold}},
  "comparator": "{{comparator}}",
  "status": "{{status}}"
}`;

export default function RuleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [rule, setRule] = useState<Partial<Rule>>({
    name: '',
    enabled: true,
    scheduleSeconds: 60,
    timeRangeMinutes: 5,
    threshold: 10,
    comparator: 'gt',
    webhookUrl: '',
    webhookBody: DEFAULT_WEBHOOK_BODY,
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Alerts', href: '/app/alerts' },
      { text: isNew ? 'Create rule' : rule.name || '(loading)' },
    ]);
  }, [setBreadcrumbs, isNew, rule.name]);

  const { data: existing } = useQuery({
    queryKey: ['rule', id],
    queryFn: () => getRule(id!),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) setRule(existing);
  }, [existing]);

  const { data: dataViews = [] } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  useEffect(() => {
    if (!rule.dataViewId && dataViews.length > 0) {
      setRule(r => ({ ...r, dataViewId: dataViews[0].id! }));
    }
  }, [dataViews, rule.dataViewId]);

  const saveMutation = useMutation({
    mutationFn: async (r: Partial<Rule>) => isNew ? createRule(r) : updateRule(id!, r),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toasts.addSuccess('Rule saved');
      navigate('/app/alerts');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSave = () => {
    if (!rule.name?.trim()) { toasts.addWarning('Name is required'); return; }
    if (!rule.dataViewId) { toasts.addWarning('Data view is required'); return; }
    if (!rule.webhookUrl?.trim()) { toasts.addWarning('Webhook URL is required'); return; }
    if ((rule.scheduleSeconds || 0) < 10) { toasts.addWarning('Schedule must be at least 10s'); return; }
    saveMutation.mutate(rule);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>{isNew ? 'Create rule' : 'Edit rule'}</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiButtonEmpty onClick={() => navigate('/app/alerts')}>Cancel</EuiButtonEmpty>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton fill onClick={handleSave} isLoading={saveMutation.isPending}>Save</EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {!isNew && rule.lastStatus && (
        <>
          <EuiPanel hasBorder>
            <EuiFlexGroup alignItems="center">
              <EuiFlexItem>
                <EuiText size="s">
                  <strong>Last run:</strong> {rule.lastRunAt ? new Date(rule.lastRunAt).toLocaleString() : 'never'} ·{' '}
                  <strong>Status:</strong>{' '}
                  <EuiBadge color={rule.lastStatus === 'firing' ? 'danger' : rule.lastStatus === 'error' ? 'warning' : 'success'}>
                    {rule.lastStatus}
                  </EuiBadge>{' '}·{' '}
                  <strong>Hits:</strong> {rule.lastHitCount ?? 0}
                </EuiText>
                {rule.lastError && <EuiText size="xs" color="danger">Error: {rule.lastError}</EuiText>}
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiPanel>
          <EuiSpacer />
        </>
      )}

      <EuiForm style={{ maxWidth: 720 }}>
        <EuiTitle size="xs"><h3>Rule details</h3></EuiTitle>
        <EuiSpacer size="s" />
        <EuiFormRow label="Name">
          <EuiFieldText value={rule.name || ''} onChange={e => setRule(r => ({ ...r, name: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Description">
          <EuiFieldText value={rule.description || ''} onChange={e => setRule(r => ({ ...r, description: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Enabled">
          <EuiSwitch
            label={rule.enabled ? 'on' : 'off'}
            checked={!!rule.enabled}
            onChange={e => setRule(r => ({ ...r, enabled: e.target.checked }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Schedule (seconds)" helpText="Minimum 10. How often to run the rule.">
          <EuiFieldNumber
            value={rule.scheduleSeconds || 60}
            min={10}
            onChange={e => setRule(r => ({ ...r, scheduleSeconds: Number(e.target.value) || 60 }))}
          />
        </EuiFormRow>

        <EuiSpacer />
        <EuiTitle size="xs"><h3>Query</h3></EuiTitle>
        <EuiSpacer size="s" />
        <EuiFormRow label="Data view">
          <EuiSelect
            options={[{ value: '', text: '-- Select --' }, ...dataViews.map(dv => ({ value: dv.id!, text: dv.name || dv.title }))]}
            value={rule.dataViewId || ''}
            onChange={e => setRule(r => ({ ...r, dataViewId: e.target.value }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Query (optional)" helpText="Lucene query_string syntax, or leave empty to match all">
          <EuiFieldText value={rule.query || ''} onChange={e => setRule(r => ({ ...r, query: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Time range (minutes)" helpText="Lookback window from now">
          <EuiFieldNumber
            value={rule.timeRangeMinutes || 5}
            min={1}
            onChange={e => setRule(r => ({ ...r, timeRangeMinutes: Number(e.target.value) || 5 }))}
          />
        </EuiFormRow>

        <EuiSpacer />
        <EuiTitle size="xs"><h3>Threshold</h3></EuiTitle>
        <EuiSpacer size="s" />
        <EuiFlexGroup>
          <EuiFlexItem>
            <EuiFormRow label="Comparator">
              <EuiSelect
                options={[
                  { value: 'gt', text: 'Greater than (>)' },
                  { value: 'lt', text: 'Less than (<)' },
                  { value: 'eq', text: 'Equal to (=)' },
                ]}
                value={rule.comparator || 'gt'}
                onChange={e => setRule(r => ({ ...r, comparator: e.target.value as Comparator }))}
              />
            </EuiFormRow>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFormRow label="Threshold">
              <EuiFieldNumber
                value={rule.threshold ?? 10}
                onChange={e => setRule(r => ({ ...r, threshold: Number(e.target.value) || 0 }))}
              />
            </EuiFormRow>
          </EuiFlexItem>
        </EuiFlexGroup>

        <EuiSpacer />
        <EuiTitle size="xs"><h3>Action — Webhook</h3></EuiTitle>
        <EuiSpacer size="s" />
        <EuiCallOut color="primary" iconType="iInCircle" size="s">
          <p>
            When the threshold is crossed, Kibana-Go posts the JSON body below to your webhook URL.
            Template variables: <code>{'{{name}}'}</code>, <code>{'{{count}}'}</code>, <code>{'{{threshold}}'}</code>, <code>{'{{comparator}}'}</code>, <code>{'{{status}}'}</code>.
            Webhooks are throttled to at most one fire per 5 minutes per rule.
          </p>
        </EuiCallOut>
        <EuiSpacer size="s" />
        <EuiFormRow label="Webhook URL" helpText="HTTP(S) endpoint that accepts POST">
          <EuiFieldText value={rule.webhookUrl || ''} onChange={e => setRule(r => ({ ...r, webhookUrl: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Webhook body (JSON template)">
          <EuiTextArea
            value={rule.webhookBody || ''}
            onChange={e => setRule(r => ({ ...r, webhookBody: e.target.value }))}
            rows={8}
            style={{ fontFamily: 'monospace', fontSize: 12 }}
          />
        </EuiFormRow>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

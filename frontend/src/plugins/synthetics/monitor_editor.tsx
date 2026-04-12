import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiFieldNumber,
  EuiSwitch,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { createMonitor, Monitor, MonitorType } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const TYPE_OPTIONS = [
  { value: 'http', text: 'HTTP' },
  { value: 'tcp', text: 'TCP' },
  { value: 'browser', text: 'Browser' },
];

const DEFAULT: Omit<Monitor, 'id'> = {
  name: '',
  type: 'http',
  enabled: true,
  url: '',
  host: '',
  port: 80,
  script: '',
  intervalSeconds: 60,
  timeoutSeconds: 30,
  tags: [],
  uptimePercent: 0,
};

export default function MonitorEditorPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Omit<Monitor, 'id'>>(DEFAULT);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Synthetics', href: '/app/synthetics' },
      { text: 'Create Monitor' },
    ]);
  }, [setBreadcrumbs]);

  const createMutation = useMutation({
    mutationFn: () => createMonitor(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['synthetics', 'monitors'] });
      toasts.addSuccess('Monitor created');
      navigate('/app/synthetics');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Create failed' }),
  });

  const set = (key: keyof typeof form, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Create Synthetic Monitor</h1></EuiTitle>
      <EuiSpacer />
      <EuiForm style={{ maxWidth: 600 }}>
        <EuiFormRow label="Name" fullWidth>
          <EuiFieldText fullWidth value={form.name} onChange={(e) => set('name', e.target.value)} />
        </EuiFormRow>
        <EuiFormRow label="Monitor Type" fullWidth>
          <EuiSelect
            fullWidth
            options={TYPE_OPTIONS}
            value={form.type}
            onChange={(e) => set('type', e.target.value as MonitorType)}
          />
        </EuiFormRow>
        {form.type === 'http' && (
          <EuiFormRow label="URL" fullWidth>
            <EuiFieldText
              fullWidth
              placeholder="https://example.com/health"
              value={form.url ?? ''}
              onChange={(e) => set('url', e.target.value)}
            />
          </EuiFormRow>
        )}
        {form.type === 'tcp' && (
          <>
            <EuiFormRow label="Host" fullWidth>
              <EuiFieldText
                fullWidth
                placeholder="example.com"
                value={form.host ?? ''}
                onChange={(e) => set('host', e.target.value)}
              />
            </EuiFormRow>
            <EuiFormRow label="Port" fullWidth>
              <EuiFieldNumber
                fullWidth
                min={1}
                max={65535}
                value={form.port ?? 80}
                onChange={(e) => set('port', parseInt(e.target.value, 10))}
              />
            </EuiFormRow>
          </>
        )}
        {form.type === 'browser' && (
          <EuiFormRow label="Script" helpText="Inline Playwright/Synthetics script" fullWidth>
            <EuiTextArea
              fullWidth
              placeholder="step('load page', async () => { ... })"
              value={form.script ?? ''}
              onChange={(e) => set('script', e.target.value)}
            />
          </EuiFormRow>
        )}
        <EuiFormRow label="Interval (seconds)" fullWidth>
          <EuiFieldNumber
            fullWidth
            min={10}
            value={form.intervalSeconds}
            onChange={(e) => set('intervalSeconds', parseInt(e.target.value, 10))}
          />
        </EuiFormRow>
        <EuiFormRow label="Timeout (seconds)" fullWidth>
          <EuiFieldNumber
            fullWidth
            min={1}
            max={300}
            value={form.timeoutSeconds}
            onChange={(e) => set('timeoutSeconds', parseInt(e.target.value, 10))}
          />
        </EuiFormRow>
        <EuiFormRow fullWidth>
          <EuiSwitch
            label="Enabled"
            checked={form.enabled}
            onChange={(e) => set('enabled', e.target.checked)}
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup gutterSize="s">
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={() => createMutation.mutate()}
              isLoading={createMutation.isPending}
              disabled={!form.name}
            >
              Create
            </EuiButton>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={() => navigate('/app/synthetics')}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

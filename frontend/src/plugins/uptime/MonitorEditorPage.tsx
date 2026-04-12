// frontend/src/plugins/uptime/MonitorEditorPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiFieldNumber,
  EuiSelect,
  EuiSwitch,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
} from '@elastic/eui';
import { getMonitor, createMonitor, updateMonitor, Monitor, MonitorType } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function MonitorEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [monitor, setMonitor] = useState<Partial<Monitor>>({
    name: '',
    type: 'http',
    enabled: true,
    intervalSeconds: 60,
    timeoutSeconds: 5,
    url: '',
    expectedStatusCode: 0,
    host: '',
    port: 443,
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'Uptime', href: '/app/observability/uptime' },
      { text: isNew ? 'Create monitor' : monitor.name || '(loading)' },
    ]);
  }, [setBreadcrumbs, isNew, monitor.name]);

  const { data: existing } = useQuery({
    queryKey: ['monitor', id],
    queryFn: () => getMonitor(id!),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) setMonitor(existing);
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: async (m: Partial<Monitor>) => isNew ? createMonitor(m) : updateMonitor(id!, m),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
      toasts.addSuccess('Monitor saved');
      navigate('/app/observability/uptime');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSave = () => {
    if (!monitor.name?.trim()) { toasts.addWarning('Name is required'); return; }
    if ((monitor.intervalSeconds || 0) < 10) { toasts.addWarning('Interval must be at least 10s'); return; }
    if (monitor.type === 'http' && !monitor.url?.trim()) { toasts.addWarning('URL is required for HTTP monitor'); return; }
    if (monitor.type === 'tcp' && (!monitor.host?.trim() || !monitor.port)) { toasts.addWarning('Host and port are required for TCP monitor'); return; }
    saveMutation.mutate(monitor);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>{isNew ? 'Create monitor' : 'Edit monitor'}</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}><EuiButtonEmpty onClick={() => navigate('/app/observability/uptime')}>Cancel</EuiButtonEmpty></EuiFlexItem>
            <EuiFlexItem grow={false}><EuiButton fill onClick={handleSave} isLoading={saveMutation.isPending}>Save</EuiButton></EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiForm style={{ maxWidth: 720 }}>
        <EuiFormRow label="Name">
          <EuiFieldText value={monitor.name || ''} onChange={e => setMonitor(m => ({ ...m, name: e.target.value }))} />
        </EuiFormRow>
        <EuiFormRow label="Type">
          <EuiSelect
            options={[
              { value: 'http', text: 'HTTP' },
              { value: 'tcp', text: 'TCP' },
            ]}
            value={monitor.type || 'http'}
            onChange={e => setMonitor(m => ({ ...m, type: e.target.value as MonitorType }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Enabled">
          <EuiSwitch label={monitor.enabled ? 'on' : 'off'} checked={!!monitor.enabled} onChange={e => setMonitor(m => ({ ...m, enabled: e.target.checked }))} />
        </EuiFormRow>
        <EuiFormRow label="Interval (seconds)" helpText="Minimum 10">
          <EuiFieldNumber value={monitor.intervalSeconds || 60} min={10} onChange={e => setMonitor(m => ({ ...m, intervalSeconds: Number(e.target.value) || 60 }))} />
        </EuiFormRow>
        <EuiFormRow label="Timeout (seconds)">
          <EuiFieldNumber value={monitor.timeoutSeconds || 5} min={1} max={60} onChange={e => setMonitor(m => ({ ...m, timeoutSeconds: Number(e.target.value) || 5 }))} />
        </EuiFormRow>

        {monitor.type === 'http' && (
          <>
            <EuiSpacer />
            <EuiFormRow label="URL" helpText="e.g. https://example.com/health">
              <EuiFieldText value={monitor.url || ''} onChange={e => setMonitor(m => ({ ...m, url: e.target.value }))} />
            </EuiFormRow>
            <EuiFormRow label="Expected status code" helpText="0 = any 2xx is up">
              <EuiFieldNumber value={monitor.expectedStatusCode || 0} min={0} max={599} onChange={e => setMonitor(m => ({ ...m, expectedStatusCode: Number(e.target.value) || 0 }))} />
            </EuiFormRow>
          </>
        )}

        {monitor.type === 'tcp' && (
          <>
            <EuiSpacer />
            <EuiFormRow label="Host">
              <EuiFieldText value={monitor.host || ''} onChange={e => setMonitor(m => ({ ...m, host: e.target.value }))} />
            </EuiFormRow>
            <EuiFormRow label="Port">
              <EuiFieldNumber value={monitor.port || 0} min={1} max={65535} onChange={e => setMonitor(m => ({ ...m, port: Number(e.target.value) || 0 }))} />
            </EuiFormRow>
          </>
        )}
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

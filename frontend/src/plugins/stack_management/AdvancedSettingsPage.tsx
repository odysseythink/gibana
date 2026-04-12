// frontend/src/plugins/stack_management/AdvancedSettingsPage.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiSelect,
  EuiFieldText,
  EuiFieldNumber,
  EuiButton,
  EuiSpacer,
  EuiText,
  EuiLoadingSpinner,
  EuiCallOut,
} from '@elastic/eui';
import { getAdvancedSettings, saveAdvancedSettings, AdvancedSettings } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function AdvancedSettingsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const [settings, setSettings] = useState<AdvancedSettings | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Advanced Settings' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['advanced-settings'],
    queryFn: getAdvancedSettings,
  });

  useEffect(() => {
    if (data && !settings) setSettings(data);
  }, [data, settings]);

  const mutation = useMutation({
    mutationFn: saveAdvancedSettings,
    onSuccess: () => {
      if (settings) {
        try {
          localStorage.setItem('gibana-theme', settings.theme);
        } catch {}
      }
      toasts.addSuccess('Settings saved. Reload the page to apply theme changes.');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  if (isLoading || !settings) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Advanced Settings</h1></EuiTitle>
      <EuiSpacer />
      <EuiCallOut color="primary" iconType="iInCircle" size="s">
        <p>These preferences apply to your current space. Use the Spaces page to manage per-space settings.</p>
      </EuiCallOut>
      <EuiSpacer />
      <EuiForm style={{ maxWidth: 600 }}>
        <EuiText size="s"><h3>General</h3></EuiText>
        <EuiSpacer size="s" />
        <EuiFormRow label="Theme" helpText="Color mode (applied on next reload)">
          <EuiSelect
            options={[
              { value: 'light', text: 'Light' },
              { value: 'dark', text: 'Dark' },
            ]}
            value={settings.theme}
            onChange={e => setSettings(s => ({ ...s!, theme: e.target.value as 'light' | 'dark' }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Timezone" helpText='Use "Browser" for local time'>
          <EuiFieldText
            value={settings.timezone}
            onChange={e => setSettings(s => ({ ...s!, timezone: e.target.value }))}
          />
        </EuiFormRow>
        <EuiFormRow label="Date format">
          <EuiFieldText
            value={settings.dateFormat}
            onChange={e => setSettings(s => ({ ...s!, dateFormat: e.target.value }))}
          />
        </EuiFormRow>

        <EuiSpacer />
        <EuiText size="s"><h3>Discover</h3></EuiText>
        <EuiSpacer size="s" />
        <EuiFormRow label="Default rows per page">
          <EuiFieldNumber
            value={settings.discoverDefaultRowsPerPage}
            onChange={e => setSettings(s => ({ ...s!, discoverDefaultRowsPerPage: Number(e.target.value) || 100 }))}
            min={10}
            max={1000}
          />
        </EuiFormRow>

        <EuiSpacer />
        <EuiText size="s"><h3>Dashboard</h3></EuiText>
        <EuiSpacer size="s" />
        <EuiFormRow label="Default refresh interval">
          <EuiSelect
            options={[
              { value: 'off', text: 'Off' },
              { value: '5s', text: '5 seconds' },
              { value: '10s', text: '10 seconds' },
              { value: '30s', text: '30 seconds' },
              { value: '1m', text: '1 minute' },
              { value: '5m', text: '5 minutes' },
            ]}
            value={settings.dashboardDefaultRefreshInterval}
            onChange={e => setSettings(s => ({ ...s!, dashboardDefaultRefreshInterval: e.target.value }))}
          />
        </EuiFormRow>

        <EuiSpacer />
        <EuiButton fill onClick={() => mutation.mutate(settings)} isLoading={mutation.isPending}>
          Save
        </EuiButton>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

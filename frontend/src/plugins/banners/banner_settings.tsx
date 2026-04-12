// frontend/src/plugins/banners/banner_settings.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiButton,
  EuiCallOut,
  EuiColorPicker,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiForm,
  EuiFormRow,
  EuiPageTemplate,
  EuiSpacer,
  EuiTextArea,
  EuiTitle,
  useColorPickerState,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

interface BannerConfig {
  text: string;
  color: string;
  link: string;
  enabled: boolean;
}

const STORAGE_KEY = 'kibana_banner_config';

function loadConfig(): BannerConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return { text: '', color: '#0071c2', link: '', enabled: false };
}

export default function BannerSettingsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const [config, setConfig] = useState<BannerConfig>(loadConfig);
  const [color, setColor, colorErrors] = useColorPickerState(config.color);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Banners' },
    ]);
  }, [setBreadcrumbs]);

  const save = () => {
    const updated = { ...config, color };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setConfig(updated);
    toasts.addSuccess('Banner settings saved');
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Custom Banner</h1></EuiTitle>
      <EuiSpacer />
      {config.enabled && config.text && (
        <EuiCallOut
          title={config.text}
          color="primary"
          style={{ backgroundColor: config.color }}
        />
      )}
      <EuiSpacer />
      <EuiForm>
        <EuiFormRow label="Banner text" fullWidth>
          <EuiTextArea
            value={config.text}
            onChange={(e) => setConfig((c) => ({ ...c, text: e.target.value }))}
            rows={3}
            fullWidth
            placeholder="Enter banner message..."
          />
        </EuiFormRow>
        <EuiFormRow label="Background color" fullWidth>
          <EuiColorPicker
            color={color}
            onChange={setColor}
            isInvalid={!!colorErrors}
          />
        </EuiFormRow>
        <EuiFormRow label="Link URL (optional)" fullWidth>
          <EuiFieldText
            value={config.link}
            onChange={(e) => setConfig((c) => ({ ...c, link: e.target.value }))}
            placeholder="https://example.com"
            fullWidth
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill={config.enabled}
              onClick={() => setConfig((c) => ({ ...c, enabled: !c.enabled }))}
            >
              {config.enabled ? 'Disable banner' : 'Enable banner'}
            </EuiButton>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={save}>
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

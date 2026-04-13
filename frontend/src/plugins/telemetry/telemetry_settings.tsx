// frontend/src/plugins/telemetry/telemetry_settings.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiButton,
  EuiCallOut,
  EuiCheckbox,
  EuiForm,
  EuiFormRow,
  EuiPageTemplate,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const STORAGE_KEY = 'gibana_telemetry_optin';

function loadOptIn(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== 'false';
}

export default function TelemetrySettingsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const [optedIn, setOptedIn] = useState<boolean>(loadOptIn);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Usage Collection' },
    ]);
  }, [setBreadcrumbs]);

  const save = () => {
    localStorage.setItem(STORAGE_KEY, String(optedIn));
    toasts.addSuccess(`Usage collection ${optedIn ? 'enabled' : 'disabled'}`);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Usage Collection</h1></EuiTitle>
      <EuiSpacer />
      <EuiCallOut title="Help improve Elastic" color="primary" iconType="heart">
        <EuiText size="s">
          <p>
            Opt in to share usage statistics with Elastic to help improve the product.
            No sensitive data is collected.
          </p>
        </EuiText>
      </EuiCallOut>
      <EuiSpacer />
      <EuiForm>
        <EuiFormRow>
          <EuiCheckbox
            id="telemetry-optin"
            label="Send usage statistics to Elastic"
            checked={optedIn}
            onChange={(e) => setOptedIn(e.target.checked)}
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiButton fill onClick={save}>
          Save changes
        </EuiButton>
      </EuiForm>
    </EuiPageTemplate.Section>
  );
}

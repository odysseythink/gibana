import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFormRow,
  EuiFieldText,
  EuiButton,
  EuiText,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function FleetSettingsPage() {
  const { setBreadcrumbs } = useChrome();
  const [fleetServerHost, setFleetServerHost] = useState('https://fleet-server:8220');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Fleet', href: '/app/fleet' },
      { text: 'Settings' },
    ]);
  }, [setBreadcrumbs]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Fleet Settings</h1></EuiTitle>
      <EuiSpacer />

      {saved && (
        <>
          <EuiCallOut title="Settings saved" color="success" iconType="check" />
          <EuiSpacer />
        </>
      )}

      <EuiPanel>
        <EuiTitle size="s"><h2>Fleet Server</h2></EuiTitle>
        <EuiSpacer size="m" />
        <EuiText size="s" color="subdued">
          <p>Configure the Fleet Server host that agents connect to.</p>
        </EuiText>
        <EuiSpacer size="m" />
        <EuiFormRow label="Fleet Server host URL" helpText="The URL that Elastic Agents will use to connect to Fleet Server.">
          <EuiFieldText
            value={fleetServerHost}
            onChange={(e) => setFleetServerHost(e.target.value)}
            placeholder="https://fleet-server:8220"
          />
        </EuiFormRow>
        <EuiSpacer size="m" />
        <EuiFlexGroup>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleSave}>
              Save settings
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

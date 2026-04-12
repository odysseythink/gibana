import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiText,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
  EuiBadge,
  EuiPanel,
  EuiCallOut,
  EuiButtonEmpty,
} from '@elastic/eui';
import { INTEGRATIONS } from './integrations_data';
import { useChrome } from '../../services/chrome';

export default function IntegrationDetailPage() {
  const { pkgName } = useParams<{ pkgName: string }>();
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);

  const integration = INTEGRATIONS.find((i) => i.name === pkgName);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Integrations', href: '/app/integrations' },
      { text: integration?.title ?? pkgName ?? '' },
    ]);
  }, [setBreadcrumbs, integration, pkgName]);

  if (!integration) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut title="Integration not found" color="danger" iconType="alert">
          <p>The integration "{pkgName}" was not found.</p>
        </EuiCallOut>
        <EuiSpacer />
        <EuiButtonEmpty onClick={() => navigate('/app/integrations')}>
          Back to Integrations
        </EuiButtonEmpty>
      </EuiPageTemplate.Section>
    );
  }

  const handleInstall = () => {
    setInstalling(true);
    setTimeout(() => {
      setInstalled(true);
      setInstalling(false);
    }, 1200);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiButtonEmpty iconType="arrowLeft" onClick={() => navigate('/app/integrations')}>
        Back
      </EuiButtonEmpty>
      <EuiSpacer size="m" />

      <EuiFlexGroup alignItems="center">
        <EuiFlexItem grow={false}>
          <EuiIcon size="xxl" type={integration.iconType || 'package'} />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiTitle><h1>{integration.title}</h1></EuiTitle>
          <EuiFlexGroup gutterSize="s" alignItems="center">
            <EuiFlexItem grow={false}>
              <EuiBadge color="hollow">v{integration.version}</EuiBadge>
            </EuiFlexItem>
            {integration.categories.map((cat) => (
              <EuiFlexItem key={cat} grow={false}>
                <EuiBadge color="hollow">{cat.replace(/_/g, ' ')}</EuiBadge>
              </EuiFlexItem>
            ))}
          </EuiFlexGroup>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          {installed ? (
            <EuiCallOut title="Installed" color="success" iconType="check" />
          ) : (
            <EuiButton fill isLoading={installing} onClick={handleInstall}>
              Add integration
            </EuiButton>
          )}
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiPanel>
        <EuiTitle size="s"><h2>Overview</h2></EuiTitle>
        <EuiSpacer size="m" />
        <EuiText>
          <p>{integration.description}</p>
          <p>
            This integration collects and parses data from {integration.title}, providing dashboards,
            visualizations, and alerts out of the box. Once added to an agent policy, your Fleet
            agents will start collecting data automatically.
          </p>
        </EuiText>
      </EuiPanel>

      <EuiSpacer />

      <EuiPanel>
        <EuiTitle size="s"><h2>What data does this integration collect?</h2></EuiTitle>
        <EuiSpacer size="m" />
        <EuiText>
          <ul>
            <li><strong>Logs</strong> — Access, error, and system logs</li>
            <li><strong>Metrics</strong> — Performance metrics and statistics</li>
            <li><strong>Dashboards</strong> — Pre-built visualizations and dashboards</li>
          </ul>
        </EuiText>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

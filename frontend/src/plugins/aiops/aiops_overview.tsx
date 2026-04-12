import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiCard,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function AIOpsOverviewPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'AIOps' },
    ]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>AIOps</h1></EuiTitle>
      <EuiSpacer size="s" />
      <EuiSpacer />
      <EuiFlexGroup>
        <EuiFlexItem style={{ maxWidth: 340 }}>
          <EuiCard
            icon={<EuiIcon size="xxl" type="alert" />}
            title="Log Rate Analysis"
            description="Detect log rate spikes and identify the fields and values that contribute to those spikes."
            onClick={() => navigate('/app/ml/aiops/log_rate')}
          />
        </EuiFlexItem>
        <EuiFlexItem style={{ maxWidth: 340 }}>
          <EuiCard
            icon={<EuiIcon size="xxl" type="visLine" />}
            title="Change Point Detection"
            description="Find statistically significant change points in the distribution of a field over time."
            onClick={() => navigate('/app/ml/aiops/change_points')}
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

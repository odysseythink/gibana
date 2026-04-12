// frontend/src/plugins/security_solution/overview.tsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiStat,
  EuiSpacer,
  EuiText,
  EuiBadge,
  EuiIcon,
  EuiLoadingSpinner,
  EuiHorizontalRule,
} from '@elastic/eui';
import { listSignals, listRules, Signal, Severity } from './service';
import { useChrome } from '../../services/chrome';

const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export default function SecurityOverview() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Overview' }]);
  }, [setBreadcrumbs]);

  const { data: signalsData, isLoading: signalsLoading } = useQuery({
    queryKey: ['siem-signals', 'open'],
    queryFn: () => listSignals({ status: 'open' }),
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['siem-rules'],
    queryFn: listRules,
  });

  const signals = signalsData?.signals || [];
  const openCount = signalsData?.total || 0;
  const enabledRules = rules.filter((r) => r.enabled).length;

  const criticalCount = signals.filter((s: Signal) => s.severity === 'critical').length;
  const highCount = signals.filter((s: Signal) => s.severity === 'high').length;

  const recentSignals = signals.slice(0, 5);

  if (signalsLoading || rulesLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l">
        <h1>Security Overview</h1>
      </EuiTitle>
      <EuiSpacer size="l" />

      {/* Stats row */}
      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={openCount}
              description="Open Alerts"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={criticalCount}
              description="Critical Severity"
              titleColor="danger"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={highCount}
              description="High Severity"
              titleColor="warning"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={enabledRules}
              description="Active Rules"
              titleColor="primary"
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiFlexGroup>
        {/* Recent signals */}
        <EuiFlexItem grow={2}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
              <EuiFlexItem>
                <EuiTitle size="s"><h3>Recent Alerts</h3></EuiTitle>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiText size="s">
                  <a onClick={() => navigate('/app/security/alerts')} style={{ cursor: 'pointer' }}>
                    View all
                  </a>
                </EuiText>
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiHorizontalRule margin="s" />
            {recentSignals.length === 0 ? (
              <EuiText size="s" color="subdued">
                <p>No open alerts</p>
              </EuiText>
            ) : (
              recentSignals.map((sig: Signal) => (
                <EuiFlexGroup key={sig.id} alignItems="center" gutterSize="s">
                  <EuiFlexItem grow={false}>
                    <EuiIcon type="warning" color={sig.severity === 'critical' ? 'danger' : 'warning'} />
                  </EuiFlexItem>
                  <EuiFlexItem>
                    <EuiText size="s">
                      <strong>{sig.rule_name}</strong>
                      {sig.host_name && <span style={{ color: '#69707d' }}> — {sig.host_name}</span>}
                    </EuiText>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiBadge color={SEVERITY_COLOR[sig.severity]}>{sig.severity}</EuiBadge>
                  </EuiFlexItem>
                </EuiFlexGroup>
              ))
            )}
          </EuiPanel>
        </EuiFlexItem>

        {/* Threat summary */}
        <EuiFlexItem grow={1}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Detection Rules</h3></EuiTitle>
            <EuiHorizontalRule margin="s" />
            <EuiStat
              title={rules.length}
              description="Total Rules"
              textAlign="left"
            />
            <EuiSpacer size="s" />
            <EuiStat
              title={enabledRules}
              description="Enabled"
              titleColor="success"
              textAlign="left"
            />
            <EuiSpacer size="s" />
            <EuiStat
              title={rules.length - enabledRules}
              description="Disabled"
              titleColor="subdued"
              textAlign="left"
            />
            <EuiSpacer size="m" />
            <EuiText size="s">
              <a onClick={() => navigate('/app/security/rules')} style={{ cursor: 'pointer' }}>
                Manage rules
              </a>
            </EuiText>
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

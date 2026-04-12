// frontend/src/plugins/upgrade_assistant/upgrade_page.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiAccordion,
  EuiBadge,
  EuiCallOut,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { getUpgradeStatus } from './service';
import { useChrome } from '../../services/chrome';

interface Deprecation {
  level: string;
  message: string;
  url: string;
  details?: string;
}

export default function UpgradePage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Upgrade Assistant' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['upgrade-status'],
    queryFn: getUpgradeStatus,
  });

  const allDeprecations: Deprecation[] = [];
  if (data) {
    for (const key of ['cluster_settings', 'node_settings', 'ml_settings', 'index_settings']) {
      const items = data[key];
      if (Array.isArray(items)) {
        allDeprecations.push(...items);
      }
    }
  }
  const critical = allDeprecations.filter((d) => d.level === 'critical');
  const warnings = allDeprecations.filter((d) => d.level !== 'critical');

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Upgrade Assistant</h1></EuiTitle>
      <EuiSpacer />
      {isLoading && <EuiLoadingSpinner size="xl" />}
      {error && (
        <EuiCallOut title="Failed to load deprecations" color="danger" iconType="alert">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      )}
      {!isLoading && !error && allDeprecations.length === 0 && (
        <EuiEmptyPrompt
          iconType="checkInCircleFilled"
          iconColor="success"
          title={<h2>No deprecations found</h2>}
          body={<p>Your cluster is ready to upgrade. No critical issues detected.</p>}
        />
      )}
      {critical.length > 0 && (
        <>
          <EuiCallOut title={`${critical.length} critical issue(s)`} color="danger" iconType="alert">
            <p>Resolve these issues before upgrading.</p>
          </EuiCallOut>
          <EuiSpacer />
          {critical.map((d, i) => (
            <EuiAccordion
              key={i}
              id={`critical-${i}`}
              buttonContent={
                <span>
                  <EuiBadge color="danger">CRITICAL</EuiBadge> {d.message}
                </span>
              }
              paddingSize="s"
            >
              <EuiText size="s">
                <p>{d.details}</p>
                {d.url && <a href={d.url} target="_blank" rel="noreferrer">Learn more</a>}
              </EuiText>
            </EuiAccordion>
          ))}
          <EuiSpacer />
        </>
      )}
      {warnings.length > 0 && (
        <>
          <EuiTitle size="s"><h2>Warnings ({warnings.length})</h2></EuiTitle>
          <EuiSpacer size="s" />
          {warnings.map((d, i) => (
            <EuiAccordion
              key={i}
              id={`warning-${i}`}
              buttonContent={
                <span>
                  <EuiBadge color="warning">WARNING</EuiBadge> {d.message}
                </span>
              }
              paddingSize="s"
            >
              <EuiText size="s">
                <p>{d.details}</p>
                {d.url && <a href={d.url} target="_blank" rel="noreferrer">Learn more</a>}
              </EuiText>
            </EuiAccordion>
          ))}
        </>
      )}
    </EuiPageTemplate.Section>
  );
}

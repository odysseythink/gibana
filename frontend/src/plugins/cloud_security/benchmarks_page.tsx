// frontend/src/plugins/cloud_security/benchmarks_page.tsx
import React, { useEffect } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiStat,
  EuiBasicTable,
  EuiBadge,
  EuiHorizontalRule,
  EuiProgress,
  EuiText,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface Benchmark {
  id: string;
  name: string;
  version: string;
  cloud_provider: string;
  passed: number;
  failed: number;
  total: number;
}

const BENCHMARKS: Benchmark[] = [
  { id: '1', name: 'CIS Amazon Web Services Foundations', version: '1.5.0', cloud_provider: 'AWS', passed: 34, failed: 12, total: 46 },
  { id: '2', name: 'CIS Google Cloud Platform Foundation', version: '2.0.0', cloud_provider: 'GCP', passed: 28, failed: 8, total: 36 },
  { id: '3', name: 'CIS Microsoft Azure Foundations', version: '2.0.0', cloud_provider: 'Azure', passed: 45, failed: 5, total: 50 },
];

export default function BenchmarksPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Security' },
      { text: 'Cloud Security Posture' },
      { text: 'Benchmarks' },
    ]);
  }, [setBreadcrumbs]);

  const columns = [
    {
      field: 'name',
      name: 'Benchmark',
      render: (n: string) => <strong>{n}</strong>,
    },
    {
      field: 'cloud_provider',
      name: 'Provider',
      width: '90px',
      render: (p: string) => <EuiBadge color="primary">{p}</EuiBadge>,
    },
    { field: 'version', name: 'Version', width: '90px' },
    {
      field: 'passed',
      name: 'Score',
      render: (passed: number, item: Benchmark) => {
        const pct = Math.round((passed / item.total) * 100);
        return (
          <EuiFlexGroup alignItems="center" gutterSize="s">
            <EuiFlexItem grow={false} style={{ minWidth: 40 }}>
              <EuiText size="xs">{pct}%</EuiText>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiProgress
                value={pct}
                max={100}
                color={pct >= 80 ? 'success' : pct >= 60 ? 'warning' : 'danger'}
                size="m"
              />
            </EuiFlexItem>
          </EuiFlexGroup>
        );
      },
    },
    {
      field: 'passed',
      name: 'Passed',
      width: '80px',
      render: (n: number) => <span style={{ color: '#017D73' }}>{n}</span>,
    },
    {
      field: 'failed',
      name: 'Failed',
      width: '80px',
      render: (n: number) => <span style={{ color: n > 0 ? '#bd271e' : undefined }}>{n}</span>,
    },
    { field: 'total', name: 'Total', width: '70px' },
  ];

  const totalPassed = BENCHMARKS.reduce((s, b) => s + b.passed, 0);
  const totalFailed = BENCHMARKS.reduce((s, b) => s + b.failed, 0);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>CIS Benchmarks</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={BENCHMARKS.length} description="Active Benchmarks" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={totalPassed} description="Total Passed" titleColor="success" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={totalFailed} description="Total Failed" titleColor="danger" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Benchmarks Overview</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={BENCHMARKS} columns={columns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

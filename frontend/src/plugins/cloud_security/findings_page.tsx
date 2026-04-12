// frontend/src/plugins/cloud_security/findings_page.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  EuiHealth,
  EuiHorizontalRule,
  EuiFieldSearch,
  EuiSelect,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

type FindingResult = 'passed' | 'failed';
type FindingSeverity = 'low' | 'medium' | 'high' | 'critical';

interface CspFinding {
  id: string;
  rule_name: string;
  benchmark: string;
  resource_name: string;
  resource_type: string;
  result: FindingResult;
  severity: FindingSeverity;
  timestamp: string;
  remediation?: string;
}

const FINDINGS: CspFinding[] = [
  { id: '1', rule_name: 'S3 bucket not publicly accessible', benchmark: 'CIS AWS 1.5', resource_name: 'prod-s3-bucket', resource_type: 'S3 Bucket', result: 'passed', severity: 'high', timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: '2', rule_name: 'Root account MFA enabled', benchmark: 'CIS AWS 1.14', resource_name: 'AWS Root Account', resource_type: 'IAM', result: 'failed', severity: 'critical', timestamp: new Date(Date.now() - 3600000).toISOString(), remediation: 'Enable MFA on the root account via IAM console.' },
  { id: '3', rule_name: 'Security groups restrict inbound SSH', benchmark: 'CIS AWS 4.1', resource_name: 'sg-0abc123def', resource_type: 'Security Group', result: 'failed', severity: 'high', timestamp: new Date(Date.now() - 7200000).toISOString(), remediation: 'Remove 0.0.0.0/0 from SSH inbound rules.' },
  { id: '4', rule_name: 'CloudTrail enabled in all regions', benchmark: 'CIS AWS 2.1', resource_name: 'production-trail', resource_type: 'CloudTrail', result: 'passed', severity: 'medium', timestamp: new Date(Date.now() - 7200000).toISOString() },
  { id: '5', rule_name: 'EBS volumes encrypted', benchmark: 'CIS AWS 2.2', resource_name: 'vol-0987654321', resource_type: 'EBS Volume', result: 'failed', severity: 'medium', timestamp: new Date(Date.now() - 10800000).toISOString(), remediation: 'Enable encryption for all EBS volumes.' },
  { id: '6', rule_name: 'VPC flow logs enabled', benchmark: 'CIS AWS 2.9', resource_name: 'vpc-0a1b2c3d4', resource_type: 'VPC', result: 'passed', severity: 'medium', timestamp: new Date(Date.now() - 10800000).toISOString() },
];

const SEVERITY_COLOR: Record<FindingSeverity, string> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export default function FindingsPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState<FindingResult | ''>('');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Cloud Security Posture' }, { text: 'Findings' }]);
  }, [setBreadcrumbs]);

  const filtered = FINDINGS.filter((f) => {
    const matchesSearch =
      !search ||
      f.rule_name.toLowerCase().includes(search.toLowerCase()) ||
      f.resource_name.toLowerCase().includes(search.toLowerCase());
    const matchesResult = !resultFilter || f.result === resultFilter;
    return matchesSearch && matchesResult;
  });

  const columns = [
    {
      field: 'result',
      name: 'Result',
      width: '90px',
      render: (r: FindingResult) => (
        <EuiHealth color={r === 'passed' ? 'success' : 'danger'}>{r}</EuiHealth>
      ),
    },
    {
      field: 'rule_name',
      name: 'Rule',
      render: (name: string) => <strong>{name}</strong>,
    },
    { field: 'benchmark', name: 'Benchmark', width: '130px' },
    { field: 'resource_name', name: 'Resource', width: '180px' },
    { field: 'resource_type', name: 'Type', width: '120px' },
    {
      field: 'severity',
      name: 'Severity',
      width: '110px',
      render: (s: FindingSeverity) => <EuiBadge color={SEVERITY_COLOR[s]}>{s}</EuiBadge>,
    },
    {
      field: 'timestamp',
      name: 'Checked',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const passed = FINDINGS.filter((f) => f.result === 'passed').length;
  const failed = FINDINGS.filter((f) => f.result === 'failed').length;
  const score = Math.round((passed / FINDINGS.length) * 100);

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l"><h1>Cloud Security Posture</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <span
            onClick={() => navigate('/app/security/cloud_security_posture/benchmarks')}
            style={{ cursor: 'pointer', color: '#006BB4' }}
          >
            View benchmarks
          </span>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat
              title={`${score}%`}
              description="Compliance Score"
              titleColor={score >= 80 ? 'success' : score >= 60 ? 'warning' : 'danger'}
              textAlign="left"
            />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={passed} description="Passed" titleColor="success" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={failed} description="Failed" titleColor="danger" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={FINDINGS.length} description="Total Findings" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center">
          <EuiFlexItem>
            <EuiTitle size="s"><h3>Findings</h3></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFieldSearch
              placeholder="Search findings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              compressed
            />
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiSelect
              options={[
                { value: '', text: 'All' },
                { value: 'passed', text: 'Passed' },
                { value: 'failed', text: 'Failed' },
              ]}
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value as FindingResult | '')}
              compressed
            />
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={filtered} columns={columns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

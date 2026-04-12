import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiBadge,
  EuiHealth,
  EuiButton,
} from '@elastic/eui';
import { http } from '../../services/http';
import { useChrome } from '../../services/chrome';

interface AlertRule {
  id: string;
  name: string;
  ruleTypeId: string;
  enabled: boolean;
  lastExecutionStatus?: { status: string; lastExecutionDate?: string };
}

async function listObsAlerts(): Promise<AlertRule[]> {
  try {
    const res = await http.fetch<{ rules: AlertRule[] }>('/api/alerting/rules/_find?per_page=100');
    return (res.rules ?? []).filter((r: AlertRule) =>
      r.ruleTypeId?.startsWith('apm.') ||
      r.ruleTypeId?.startsWith('metrics.') ||
      r.ruleTypeId?.startsWith('logs.')
    );
  } catch {
    return [];
  }
}

export default function ObservabilityAlertsPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'Alerts' },
    ]);
  }, [setBreadcrumbs]);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['obs-alerts'],
    queryFn: listObsAlerts,
    refetchInterval: 30000,
  });

  const columns = [
    { field: 'name', name: 'Rule Name' },
    {
      field: 'ruleTypeId',
      name: 'Type',
      width: '160px',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
    },
    {
      field: 'enabled',
      name: 'Status',
      width: '90px',
      render: (e: boolean) => (
        <EuiHealth color={e ? 'success' : 'subdued'}>{e ? 'active' : 'disabled'}</EuiHealth>
      ),
    },
    {
      field: 'lastExecutionStatus',
      name: 'Last Run',
      width: '160px',
      render: (s?: { lastExecutionDate?: string }) =>
        s?.lastExecutionDate ? new Date(s.lastExecutionDate).toLocaleTimeString() : '-',
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Observability — Alerts</h1></EuiTitle>
      <EuiSpacer />
      {rules.length === 0 ? (
        <EuiEmptyPrompt
          iconType="bell"
          title={<h2>No observability alerts configured</h2>}
          body={<p>Create APM, metrics, or logs alert rules to be notified when thresholds are breached.</p>}
          actions={<EuiButton onClick={() => navigate('/app/alerts')}>Go to Alerts</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={rules} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}

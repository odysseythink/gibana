// frontend/src/plugins/security_solution/alerts_page.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiBadge,
  EuiButtonEmpty,
  EuiButton,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiSelect,
  EuiText,
} from '@elastic/eui';
import { listSignals, updateSignalStatus, Signal, Severity, SignalStatus } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export default function AlertsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<SignalStatus | ''>('open');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Alerts' }]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['siem-signals', filterStatus],
    queryFn: () => listSignals({ status: filterStatus || undefined }),
  });

  const signals = data?.signals || [];

  const statusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: SignalStatus }) =>
      updateSignalStatus(ids, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siem-signals'] });
      toasts.addSuccess('Alert status updated');
      setSelectedIds([]);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Update failed' }),
  });

  const columns = [
    {
      field: 'rule_name',
      name: 'Rule',
      render: (name: string) => <strong>{name}</strong>,
    },
    {
      field: 'severity',
      name: 'Severity',
      render: (s: Severity) => <EuiBadge color={SEVERITY_COLOR[s]}>{s}</EuiBadge>,
      width: '110px',
    },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '100px',
    },
    {
      field: 'status',
      name: 'Status',
      render: (s: SignalStatus) => (
        <EuiBadge color={s === 'open' ? 'danger' : s === 'acknowledged' ? 'warning' : 'default'}>
          {s}
        </EuiBadge>
      ),
      width: '120px',
    },
    {
      field: 'host_name',
      name: 'Host',
      render: (h: string) => h || '-',
      width: '150px',
    },
    {
      field: 'user_name',
      name: 'User',
      render: (u: string) => u || '-',
      width: '120px',
    },
    {
      field: '@timestamp',
      name: 'Time',
      render: (t: string) => new Date(t).toLocaleString(),
      width: '180px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Acknowledge',
          description: 'Acknowledge this alert',
          icon: 'check',
          type: 'icon' as const,
          onClick: (item: Signal) =>
            statusMutation.mutate({ ids: [item.id], status: 'acknowledged' }),
          available: (item: Signal) => item.status === 'open',
        },
        {
          name: 'Close',
          description: 'Close this alert',
          icon: 'cross',
          type: 'icon' as const,
          onClick: (item: Signal) =>
            statusMutation.mutate({ ids: [item.id], status: 'closed' }),
          available: (item: Signal) => item.status !== 'closed',
        },
      ],
    },
  ];

  const selection = {
    onSelectionChange: (items: Signal[]) => setSelectedIds(items.map((i) => i.id)),
  };

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Security Alerts</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup alignItems="center" gutterSize="s">
            <EuiFlexItem>
              <EuiSelect
                options={[
                  { value: '', text: 'All statuses' },
                  { value: 'open', text: 'Open' },
                  { value: 'acknowledged', text: 'Acknowledged' },
                  { value: 'closed', text: 'Closed' },
                ]}
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as SignalStatus | '')}
              />
            </EuiFlexItem>
            {selectedIds.length > 0 && (
              <>
                <EuiFlexItem>
                  <EuiButtonEmpty
                    size="s"
                    onClick={() => statusMutation.mutate({ ids: selectedIds, status: 'acknowledged' })}
                  >
                    Acknowledge ({selectedIds.length})
                  </EuiButtonEmpty>
                </EuiFlexItem>
                <EuiFlexItem>
                  <EuiButton
                    size="s"
                    color="danger"
                    onClick={() => statusMutation.mutate({ ids: selectedIds, status: 'closed' })}
                  >
                    Close ({selectedIds.length})
                  </EuiButton>
                </EuiFlexItem>
              </>
            )}
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {signals.length === 0 ? (
        <EuiEmptyPrompt
          iconType="securitySignalDetected"
          title={<h2>No alerts found</h2>}
          body={<EuiText><p>No signals match your current filter.</p></EuiText>}
        />
      ) : (
        <EuiBasicTable
          items={signals}
          columns={columns as any}
          rowHeader="rule_name"
          selection={selection}
          itemId="id"
        />
      )}
    </EuiPageTemplate.Section>
  );
}

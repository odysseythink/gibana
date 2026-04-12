import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiTabbedContent,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiBadge,
  EuiText,
} from '@elastic/eui';
import { listTransactions, listErrors, Transaction, ErrorEvent } from './service';
import { useChrome } from '../../services/chrome';

export default function ServiceDetailPage() {
  const { name = '' } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'APM', href: '/app/apm' },
      { text: name },
    ]);
  }, [setBreadcrumbs, name]);

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: ['apm', 'transactions', name],
    queryFn: () => listTransactions(name),
  });

  const { data: errors = [], isLoading: errLoading } = useQuery({
    queryKey: ['apm', 'errors', name],
    queryFn: () => listErrors(name),
  });

  const txColumns = [
    {
      field: 'name',
      name: 'Transaction',
      render: (n: string, item: Transaction) => (
        <a onClick={() => navigate(`/app/apm/traces/${item.traceId}`)} style={{ cursor: 'pointer' }}>{n}</a>
      ),
    },
    { field: 'type', name: 'Type', width: '100px', render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge> },
    {
      field: 'durationMs',
      name: 'Duration',
      width: '110px',
      render: (ms: number) => `${ms.toFixed(1)} ms`,
    },
    { field: 'result', name: 'Result', width: '100px', render: (r?: string) => r || '-' },
    {
      field: 'timestamp',
      name: 'Time',
      width: '160px',
      render: (t: string) => new Date(t).toLocaleTimeString(),
    },
  ];

  const errColumns = [
    { field: 'message', name: 'Message' },
    { field: 'type', name: 'Type', width: '130px', render: (t?: string) => t || '-' },
    { field: 'culprit', name: 'Culprit', width: '200px', render: (c?: string) => c || '-' },
    {
      field: 'timestamp',
      name: 'Time',
      width: '160px',
      render: (t: string) => new Date(t).toLocaleTimeString(),
    },
  ];

  const tabs = [
    {
      id: 'transactions',
      name: `Transactions (${transactions.length})`,
      content: txLoading
        ? <EuiLoadingSpinner />
        : <EuiBasicTable items={transactions} columns={txColumns as any} />,
    },
    {
      id: 'errors',
      name: `Errors (${errors.length})`,
      content: errLoading
        ? <EuiLoadingSpinner />
        : <EuiBasicTable items={errors} columns={errColumns as any} />,
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>{decodeURIComponent(name)}</h1></EuiTitle>
      <EuiText color="subdued"><p>Service details — transactions, errors, and dependencies</p></EuiText>
      <EuiSpacer />
      <EuiTabbedContent tabs={tabs} />
    </EuiPageTemplate.Section>
  );
}

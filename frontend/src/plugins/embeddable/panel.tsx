import React, { Suspense } from 'react';
import { EuiPanel, EuiCallOut, EuiLoadingSpinner } from '@elastic/eui';
import type { ContainerChild } from './container';

interface PresentationPanelProps {
  child: ContainerChild;
  showTitle?: boolean;
}

export function PresentationPanel({ child, showTitle = true }: PresentationPanelProps) {
  const { api, Component } = child;

  const title = api.title$?.getValue();
  const error = api.blockingError$?.getValue();

  return (
    <EuiPanel paddingSize="s" hasBorder>
      {showTitle && title && (
        <div style={{ marginBottom: 8, fontWeight: 600 }}>{title}</div>
      )}
      {error ? (
        <EuiCallOut title="Error" color="danger" iconType="error">
          <p>{error.message}</p>
        </EuiCallOut>
      ) : (
        <Suspense fallback={<EuiLoadingSpinner size="m" />}>
          <Component />
        </Suspense>
      )}
    </EuiPanel>
  );
}

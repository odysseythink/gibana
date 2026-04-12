// frontend/src/plugins/inspector/inspector_panel.tsx
import React, { useState, useEffect } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiTitle,
  EuiBadge,
  EuiSpacer,
  EuiTabs,
  EuiTab,
} from '@elastic/eui';
import type { RequestAdapter } from './request_adapter';
import type { InspectorViewDef, RequestInfo } from './types';
import { RequestsView } from './views/requests_view';

const defaultViews: InspectorViewDef[] = [
  {
    title: 'Requests',
    order: 0,
    component: RequestsView,
  },
];

export interface InspectorPanelProps {
  adapter: RequestAdapter;
  onClose: () => void;
  views?: InspectorViewDef[];
}

export function InspectorPanel({ adapter, onClose, views }: InspectorPanelProps) {
  const [requests, setRequests] = useState<RequestInfo[]>(() => adapter.getRequests());
  const [selectedViewIndex, setSelectedViewIndex] = useState(0);

  useEffect(() => {
    const unsubscribe = adapter.subscribe(() => {
      setRequests(adapter.getRequests());
    });
    return unsubscribe;
  }, [adapter]);

  const allViews = views && views.length > 0 ? views : defaultViews;
  const visibleViews = allViews.filter((v) => !v.shouldShow || v.shouldShow(requests));
  const currentView = visibleViews[selectedViewIndex] ?? visibleViews[0];

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="inspector-flyout-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2 id="inspector-flyout-title">
            Inspector{' '}
            <EuiBadge color="hollow">{requests.length}</EuiBadge>
          </h2>
        </EuiTitle>
        {visibleViews.length > 1 && (
          <>
            <EuiSpacer size="s" />
            <EuiTabs>
              {visibleViews.map((view, i) => (
                <EuiTab
                  key={view.title}
                  isSelected={i === selectedViewIndex}
                  onClick={() => setSelectedViewIndex(i)}
                >
                  {view.title}
                </EuiTab>
              ))}
            </EuiTabs>
          </>
        )}
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        {currentView && <currentView.component requests={requests} />}
      </EuiFlyoutBody>
    </EuiFlyout>
  );
}

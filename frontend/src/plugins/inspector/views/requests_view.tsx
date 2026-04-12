// frontend/src/plugins/inspector/views/requests_view.tsx
import React, { useState } from 'react';
import {
  EuiTabbedContent,
  EuiCodeBlock,
  EuiDescriptionList,
  EuiSelect,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import type { InspectorViewProps, RequestInfo } from '../types';

function StatsTab({ request }: { request: RequestInfo }) {
  if (!request.stats || Object.keys(request.stats).length === 0) {
    return <EuiText color="subdued"><p>No statistics available.</p></EuiText>;
  }

  const listItems = Object.entries(request.stats).map(([, stat]) => ({
    title: stat.label,
    description: String(stat.value),
  }));

  return <EuiDescriptionList listItems={listItems} />;
}

function RequestTab({ request }: { request: RequestInfo }) {
  if (!request.json) {
    return <EuiText color="subdued"><p>No request body available.</p></EuiText>;
  }

  return (
    <EuiCodeBlock language="json" isCopyable paddingSize="s">
      {JSON.stringify(request.json, null, 2)}
    </EuiCodeBlock>
  );
}

function ResponseTab({ request }: { request: RequestInfo }) {
  if (!request.response) {
    return <EuiText color="subdued"><p>No response available.</p></EuiText>;
  }

  return (
    <EuiCodeBlock language="json" isCopyable paddingSize="s">
      {JSON.stringify(request.response, null, 2)}
    </EuiCodeBlock>
  );
}

export function RequestsView({ requests }: InspectorViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (requests.length === 0) {
    return <EuiText color="subdued"><p>No requests recorded.</p></EuiText>;
  }

  const currentRequest = requests[selectedIndex] ?? requests[0];

  const tabs = [
    {
      id: 'statistics',
      name: 'Statistics',
      content: (
        <>
          <EuiSpacer size="m" />
          <StatsTab request={currentRequest} />
        </>
      ),
    },
    {
      id: 'request',
      name: 'Request',
      content: (
        <>
          <EuiSpacer size="m" />
          <RequestTab request={currentRequest} />
        </>
      ),
    },
    {
      id: 'response',
      name: 'Response',
      content: (
        <>
          <EuiSpacer size="m" />
          <ResponseTab request={currentRequest} />
        </>
      ),
    },
  ];

  return (
    <>
      {requests.length > 1 && (
        <>
          <EuiSelect
            options={requests.map((r, i) => ({ value: String(i), text: r.name }))}
            value={String(selectedIndex)}
            onChange={(e) => setSelectedIndex(Number(e.target.value))}
            aria-label="Select request"
          />
          <EuiSpacer size="m" />
        </>
      )}
      <EuiTabbedContent tabs={tabs} />
    </>
  );
}

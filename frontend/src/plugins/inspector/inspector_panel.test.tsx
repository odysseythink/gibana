// frontend/src/plugins/inspector/inspector_panel.test.tsx
import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { InspectorPanel } from './inspector_panel';
import { RequestAdapter } from './request_adapter';

describe('InspectorPanel', () => {
  it('renders with requests from adapter', async () => {
    const adapter = new RequestAdapter();

    await act(async () => {
      adapter.startRequest('my-search').ok({ hits: { total: 5 } });
    });

    render(<InspectorPanel adapter={adapter} onClose={() => {}} />);

    expect(screen.getByText('Inspector')).toBeInTheDocument();
    // The badge shows request count
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('shows request/response JSON tabs', async () => {
    const adapter = new RequestAdapter();

    await act(async () => {
      adapter
        .startRequest('es-query')
        .json({ query: { match_all: {} } })
        .ok({ hits: { total: 3, hits: [] } });
    });

    render(<InspectorPanel adapter={adapter} onClose={() => {}} />);

    // The tabbed content inside RequestsView shows Statistics, Request, Response
    expect(screen.getByText('Statistics')).toBeInTheDocument();
    expect(screen.getByText('Request')).toBeInTheDocument();
    expect(screen.getByText('Response')).toBeInTheDocument();
  });
});

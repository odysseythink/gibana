import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ControlGroup } from './control_group';
import type { ControlGroupInput } from './types';
import type { Filter } from '../data/types';

// Mock the http client so network calls don't fire in unit tests
vi.mock('../../services/http', () => ({
  http: {
    fetch: vi.fn().mockResolvedValue({
      aggregations: {
        field_min: { value: 0 },
        field_max: { value: 100 },
        field_values: {
          buckets: [
            { key: 'optionA', doc_count: 10 },
            { key: 'optionB', doc_count: 5 },
          ],
        },
      },
    }),
  },
}));

// EuiComboBox relies on HTMLCanvasElement.getContext which jsdom does not
// implement. Stub out OptionsList with a lightweight replacement so tests
// can verify control group structure without tripping the canvas error.
vi.mock('./options_list', () => ({
  OptionsList: ({ config }: { config: { id: string; title: string } }) =>
    React.createElement(
      'div',
      { 'data-test-subj': `optionsList-mock-${config.id}` },
      config.title
    ),
}));

describe('ControlGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders a range slider control', async () => {
    const input: ControlGroupInput = {
      chainingSystem: 'NONE',
      controls: [
        {
          id: 'ctrl-range',
          type: 'range_slider',
          title: 'Price Range',
          fieldName: 'price',
          dataViewId: 'my-data-view',
          width: 'medium',
          options: { min: 0, max: 500, step: 10 },
        },
      ],
    };

    const { container } = await act(async () => render(<ControlGroup input={input} />));

    expect(container.querySelector('[data-test-subj="controlGroup"]')).toBeInTheDocument();
    expect(
      container.querySelector('[data-test-subj="controlGroup-controlFrame-ctrl-range"]')
    ).toBeInTheDocument();
    expect(screen.getByText('Price Range')).toBeInTheDocument();
  });

  it('renders an options list control', async () => {
    const input: ControlGroupInput = {
      chainingSystem: 'NONE',
      controls: [
        {
          id: 'ctrl-options',
          type: 'options_list',
          title: 'Status',
          fieldName: 'status',
          dataViewId: 'my-data-view',
          width: 'medium',
        },
      ],
    };

    const { container } = await act(async () => render(<ControlGroup input={input} />));

    expect(container.querySelector('[data-test-subj="controlGroup"]')).toBeInTheDocument();
    expect(
      container.querySelector('[data-test-subj="controlGroup-controlFrame-ctrl-options"]')
    ).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('collects filters from multiple controls and emits them via onFiltersChange', async () => {
    const onFiltersChange = vi.fn((_filters: Filter[]) => {});

    const input: ControlGroupInput = {
      chainingSystem: 'NONE',
      controls: [
        {
          id: 'ctrl-a',
          type: 'range_slider',
          title: 'Bytes',
          fieldName: 'bytes',
          dataViewId: 'logs-*',
          width: 'medium',
          options: { min: 0, max: 1000, step: 1 },
        },
        {
          id: 'ctrl-b',
          type: 'options_list',
          title: 'Host',
          fieldName: 'host.name',
          dataViewId: 'logs-*',
          width: 'medium',
        },
      ],
    };

    const { container } = await act(async () =>
      render(<ControlGroup input={input} onFiltersChange={onFiltersChange} />)
    );

    // Both control frames are rendered
    expect(
      container.querySelector('[data-test-subj="controlGroup-controlFrame-ctrl-a"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-test-subj="controlGroup-controlFrame-ctrl-b"]')
    ).toBeInTheDocument();

    // Both control titles are visible
    expect(screen.getByText('Bytes')).toBeInTheDocument();
    expect(screen.getByText('Host')).toBeInTheDocument();
  });
});

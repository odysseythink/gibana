import { describe, it, expect, vi } from 'vitest';
import { getSuggestions } from './suggestion_api';
import type { Visualization, Suggestion, DatasourceColumn } from '../types';

function makeSuggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    title: 'Test suggestion',
    score: 0.5,
    visualizationType: 'lnsXY',
    visualizationState: {
      type: 'lnsXY',
      preferredSeriesType: 'bar',
      layers: [],
    },
    ...overrides,
  };
}

function makeViz(suggestions: Suggestion[]): Visualization {
  return {
    id: 'lnsXY',
    label: 'XY',
    icon: 'visBarVertical',
    getInitialState: (layerId: string) => ({
      type: 'lnsXY' as const,
      preferredSeriesType: 'bar' as const,
      layers: [],
    }),
    getSuggestions: vi.fn().mockReturnValue(suggestions),
    toExpression: vi.fn().mockReturnValue(null),
  };
}

const baseColumns: DatasourceColumn[] = [
  {
    columnId: 'col1',
    operationType: 'count',
    sourceField: 'Records',
    isBucketed: false,
    dataType: 'number',
  },
];

describe('getSuggestions', () => {
  it('returns suggestions sorted by score descending', () => {
    const low = makeSuggestion({ score: 0.2, title: 'Low' });
    const high = makeSuggestion({ score: 0.9, title: 'High' });
    const mid = makeSuggestion({ score: 0.5, title: 'Mid' });
    const viz = makeViz([low, high, mid]);

    const result = getSuggestions([viz], { columns: baseColumns, layerId: 'layer1' });

    expect(result[0].title).toBe('High');
    expect(result[1].title).toBe('Mid');
    expect(result[2].title).toBe('Low');
  });

  it('filters out hidden suggestions', () => {
    const visible = makeSuggestion({ title: 'Visible', score: 0.8 });
    const hidden = makeSuggestion({ title: 'Hidden', score: 0.9, hide: true });
    const viz = makeViz([visible, hidden]);

    const result = getSuggestions([viz], { columns: baseColumns, layerId: 'layer1' });

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Visible');
  });

  it('boosts preferred chart type to top', () => {
    const xyLow = makeSuggestion({ score: 0.2, visualizationType: 'lnsXY', title: 'XY Low' });
    const pieHigh = makeSuggestion({
      score: 0.9,
      visualizationType: 'lnsPie',
      title: 'Pie High',
      visualizationState: { type: 'lnsPie', shape: 'pie', layers: [] },
    });
    const viz1 = makeViz([xyLow]);
    const viz2: Visualization = {
      ...makeViz([pieHigh]),
      id: 'lnsPie',
    };

    const result = getSuggestions([viz1, viz2], {
      columns: baseColumns,
      layerId: 'layer1',
      preferredChartType: 'lnsXY',
    });

    // lnsXY suggestion should come first despite lower score
    expect(result[0].visualizationType).toBe('lnsXY');
    expect(result[1].visualizationType).toBe('lnsPie');
  });

  it('returns empty array for empty columns', () => {
    const viz = makeViz([]);

    const result = getSuggestions([viz], { columns: [], layerId: 'layer1' });

    expect(result).toEqual([]);
  });
});

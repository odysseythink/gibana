import { describe, it, expect } from 'vitest';
import { xyVisualization } from './xy/xy_visualization';
import { pieVisualization } from './pie/pie_visualization';
import { datatableVisualization } from './datatable/datatable_visualization';
import { metricVisualization } from './metric/metric_visualization';
import { gaugeVisualization } from './gauge/gauge_visualization';
import { heatmapVisualization } from './heatmap/heatmap_visualization';
import { tagcloudVisualization } from './tagcloud/tagcloud_visualization';
import type { DatasourceColumn, SuggestionContext } from '../types';

const TEST_LAYER_ID = 'layer1';

function makeColumn(
  columnId: string,
  operationType: DatasourceColumn['operationType'],
  dataType: string,
  isBucketed: boolean,
  sourceField = columnId
): DatasourceColumn {
  return { columnId, operationType, sourceField, isBucketed, dataType };
}

describe('XY visualization', () => {
  it('getInitialState returns valid XY state', () => {
    const state = xyVisualization.getInitialState(TEST_LAYER_ID);
    expect(state.type).toBe('lnsXY');
    expect(state.preferredSeriesType).toBe('bar');
    expect(state.layers).toHaveLength(1);
    expect(state.layers[0].layerId).toBe(TEST_LAYER_ID);
    expect(state.layers[0].yAccessors).toEqual([]);
  });

  it('getSuggestions scores date+metric columns as line chart with score 0.8', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('date_col', 'date_histogram', 'date', true, '@timestamp'),
      makeColumn('count_col', 'count', 'number', false),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = xyVisualization.getSuggestions(context);
    expect(suggestions.length).toBeGreaterThan(0);
    const lineSuggestion = suggestions.find(s => {
      const state = s.visualizationState as { preferredSeriesType?: string };
      return state.preferredSeriesType === 'line';
    });
    expect(lineSuggestion).toBeDefined();
    expect(lineSuggestion!.score).toBe(0.8);
  });
});

describe('Pie visualization', () => {
  it('getSuggestions scores terms+metric columns for pie chart with score 0.6', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('terms_col', 'terms', 'string', true, 'category'),
      makeColumn('sum_col', 'sum', 'number', false, 'bytes'),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = pieVisualization.getSuggestions(context);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].score).toBe(0.6);
    expect(suggestions[0].visualizationType).toBe('lnsPie');
  });
});

describe('Datatable visualization', () => {
  it('always suggests with low priority score of 0.3 for any columns', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('terms_col', 'terms', 'string', true, 'host'),
      makeColumn('count_col', 'count', 'number', false),
      makeColumn('avg_col', 'avg', 'number', false, 'duration'),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = datatableVisualization.getSuggestions(context);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].score).toBe(0.3);
    expect(suggestions[0].visualizationType).toBe('lnsDatatable');
  });
});

describe('Metric visualization', () => {
  it('suggests for a single metric column with score 0.7', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('count_col', 'count', 'number', false),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = metricVisualization.getSuggestions(context);
    expect(suggestions.length).toBe(1);
    expect(suggestions[0].score).toBe(0.7);
    expect(suggestions[0].visualizationType).toBe('lnsMetric');
    const state = suggestions[0].visualizationState as { accessor?: string };
    expect(state.accessor).toBe('count_col');
  });
});

describe('Gauge visualization', () => {
  it('getInitialState returns valid state with shape', () => {
    const state = gaugeVisualization.getInitialState(TEST_LAYER_ID);
    expect(state.type).toBe('lnsGauge');
    expect(state.layerId).toBe(TEST_LAYER_ID);
    expect(state.shape).toBe('horizontalBullet');
  });
});

describe('Heatmap visualization', () => {
  it('getSuggestions scores two-bucket+metric context at 0.5', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('col-x', 'terms', 'string', true, 'host'),
      makeColumn('col-y', 'terms', 'string', true, 'status'),
      makeColumn('col-v', 'count', 'number', false),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = heatmapVisualization.getSuggestions(context);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].score).toBe(0.5);
    expect(suggestions[0].visualizationType).toBe('lnsHeatmap');
  });
});

describe('Tagcloud visualization', () => {
  it('getSuggestions scores terms+metric context at 0.3', () => {
    const columns: DatasourceColumn[] = [
      makeColumn('col-tag', 'terms', 'string', true, 'host.keyword'),
      makeColumn('col-val', 'count', 'number', false),
    ];
    const context: SuggestionContext = { columns, layerId: TEST_LAYER_ID, changeType: 'initial' };
    const suggestions = tagcloudVisualization.getSuggestions(context);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].score).toBe(0.3);
    expect(suggestions[0].visualizationType).toBe('lnsTagcloud');
  });
});

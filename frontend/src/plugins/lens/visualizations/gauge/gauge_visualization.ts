import type {
  Visualization,
  GaugeVisualizationState,
  DatasourceState,
  Suggestion,
  SuggestionContext,
} from '../../types';

function buildEsaggsExpression(datasource: DatasourceState): string {
  const layer = datasource.layers[0];
  if (!layer) return '';
  const indexId = layer.indexPatternId ?? '';
  const aggs = layer.columns.map(col => {
    if (col.operationType === 'count') {
      return `{"id":"${col.columnId}","enabled":true,"type":"count","params":{}}`;
    }
    return `{"id":"${col.columnId}","enabled":true,"type":"${col.operationType}","params":{"field":"${col.sourceField}"}}`;
  });
  return `esaggs index="${indexId}" aggs="[${aggs.join(',')}]"`;
}

export const gaugeVisualization: Visualization<GaugeVisualizationState> = {
  id: 'lnsGauge',
  label: 'Gauge',
  icon: 'visGauge',

  getInitialState(layerId: string): GaugeVisualizationState {
    return {
      type: 'lnsGauge',
      layerId,
      metricAccessor: undefined,
      minAccessor: undefined,
      maxAccessor: undefined,
      goalAccessor: undefined,
      shape: 'horizontalBullet',
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const metricCols = columns.filter(c => !c.isBucketed);
    const suggestions: Suggestion[] = [];

    if (metricCols.length === 0) return [];

    // Single metric: score 0.4
    if (metricCols.length === 1) {
      suggestions.push({
        title: 'Gauge',
        score: 0.4,
        visualizationType: 'lnsGauge',
        visualizationState: {
          type: 'lnsGauge',
          layerId,
          shape: 'horizontalBullet',
          metricAccessor: metricCols[0].columnId,
        },
      });
    }

    // Metric + min + max (3 metric cols): score 0.6
    if (metricCols.length >= 3) {
      suggestions.push({
        title: 'Gauge with range',
        score: 0.6,
        visualizationType: 'lnsGauge',
        visualizationState: {
          type: 'lnsGauge',
          layerId,
          shape: 'horizontalBullet',
          metricAccessor: metricCols[0].columnId,
          minAccessor: metricCols[1].columnId,
          maxAccessor: metricCols[2].columnId,
        },
      });
    }

    return suggestions;
  },

  toExpression(state: GaugeVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    const metric = state.metricAccessor ? ` metricAccessor="${state.metricAccessor}"` : '';
    const min = state.minAccessor ? ` minAccessor="${state.minAccessor}"` : '';
    const max = state.maxAccessor ? ` maxAccessor="${state.maxAccessor}"` : '';
    const goal = state.goalAccessor ? ` goalAccessor="${state.goalAccessor}"` : '';
    return `${esaggs} | lens_gauge shape="${state.shape}"${metric}${min}${max}${goal}`;
  },
};

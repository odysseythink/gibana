import type {
  Visualization,
  MetricVisualizationState,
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

export const metricVisualization: Visualization<MetricVisualizationState> = {
  id: 'lnsMetric',
  label: 'Metric',
  icon: 'visMetric',

  getInitialState(layerId: string): MetricVisualizationState {
    return {
      type: 'lnsMetric',
      layerId,
      accessor: undefined,
      secondaryAccessor: undefined,
      maxAccessor: undefined,
      subtitle: undefined,
      colorMode: 'None',
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const metricCols = columns.filter(c => !c.isBucketed);

    // Metric only works well for a single metric column
    if (metricCols.length !== 1) return [];

    return [
      {
        title: 'Metric',
        score: 0.7,
        visualizationType: 'lnsMetric',
        visualizationState: {
          type: 'lnsMetric',
          layerId,
          accessor: metricCols[0].columnId,
          colorMode: 'None',
        },
      },
    ];
  },

  toExpression(state: MetricVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    const accessor = state.accessor ? ` accessor="${state.accessor}"` : '';
    return `${esaggs} | lens_metric${accessor}`;
  },
};

import type {
  Visualization,
  PieVisualizationState,
  DatasourceState,
  Suggestion,
  SuggestionContext,
} from '../../types';

function buildEsaggsExpression(datasource: DatasourceState): string {
  const layer = datasource.layers[0];
  if (!layer) return '';
  const indexId = layer.indexPatternId ?? '';
  const aggs = layer.columns.map(col => {
    if (col.operationType === 'terms') {
      return `{"id":"${col.columnId}","enabled":true,"type":"terms","params":{"field":"${col.sourceField}","size":10}}`;
    }
    if (col.operationType === 'count') {
      return `{"id":"${col.columnId}","enabled":true,"type":"count","params":{}}`;
    }
    return `{"id":"${col.columnId}","enabled":true,"type":"${col.operationType}","params":{"field":"${col.sourceField}"}}`;
  });
  return `esaggs index="${indexId}" aggs="[${aggs.join(',')}]"`;
}

export const pieVisualization: Visualization<PieVisualizationState> = {
  id: 'lnsPie',
  label: 'Pie chart',
  icon: 'visPie',

  getInitialState(layerId: string): PieVisualizationState {
    return {
      type: 'lnsPie',
      shape: 'pie',
      layers: [
        {
          layerId,
          primaryGroups: [],
          metric: undefined,
        },
      ],
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const termsCols = columns.filter(c => c.operationType === 'terms');
    const metricCols = columns.filter(c => !c.isBucketed);
    const suggestions: Suggestion[] = [];

    if (termsCols.length > 0 && metricCols.length > 0) {
      suggestions.push({
        title: 'Pie chart',
        score: 0.6,
        visualizationType: 'lnsPie',
        visualizationState: {
          type: 'lnsPie',
          shape: 'pie',
          layers: [
            {
              layerId,
              primaryGroups: termsCols.map(c => c.columnId),
              metric: metricCols[0]?.columnId,
            },
          ],
        },
      });
    }

    return suggestions;
  },

  toExpression(state: PieVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    return `${esaggs} | lens_pie shape="${state.shape}"`;
  },
};

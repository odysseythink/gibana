import type {
  Visualization,
  TagcloudVisualizationState,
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

export const tagcloudVisualization: Visualization<TagcloudVisualizationState> = {
  id: 'lnsTagcloud',
  label: 'Tag Cloud',
  icon: 'visTagCloud',

  getInitialState(layerId: string): TagcloudVisualizationState {
    return {
      type: 'lnsTagcloud',
      layerId,
      tagAccessor: undefined,
      valueAccessor: undefined,
      maxFontSize: 72,
      minFontSize: 18,
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const termsCols = columns.filter(c => c.operationType === 'terms');
    const metricCols = columns.filter(c => !c.isBucketed);

    // Terms + metric: score 0.3
    if (termsCols.length > 0 && metricCols.length > 0) {
      return [
        {
          title: 'Tag Cloud',
          score: 0.3,
          visualizationType: 'lnsTagcloud',
          visualizationState: {
            type: 'lnsTagcloud',
            layerId,
            tagAccessor: termsCols[0].columnId,
            valueAccessor: metricCols[0].columnId,
            maxFontSize: 72,
            minFontSize: 18,
          },
        },
      ];
    }

    return [];
  },

  toExpression(state: TagcloudVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    const tagAccessor = state.tagAccessor ? ` tagAccessor="${state.tagAccessor}"` : '';
    const valueAccessor = state.valueAccessor ? ` valueAccessor="${state.valueAccessor}"` : '';
    const minFontSize = state.minFontSize !== undefined ? ` minFontSize="${state.minFontSize}"` : '';
    const maxFontSize = state.maxFontSize !== undefined ? ` maxFontSize="${state.maxFontSize}"` : '';
    return `${esaggs} | lens_tagcloud${tagAccessor}${valueAccessor}${minFontSize}${maxFontSize}`;
  },
};

import type {
  Visualization,
  XYVisualizationState,
  XYLayerConfig,
  DatasourceState,
  DatasourceColumn,
  Suggestion,
  SuggestionContext,
} from '../../types';

function buildEsaggsExpression(datasource: DatasourceState): string {
  const layer = datasource.layers[0];
  if (!layer) return '';
  const indexId = layer.indexPatternId ?? '';
  const aggs = layer.columns.map((col, i) => {
    if (col.operationType === 'date_histogram') {
      return `{"id":"${col.columnId}","enabled":true,"type":"date_histogram","params":{"field":"${col.sourceField}","calendar_interval":"auto"}}`;
    }
    if (col.operationType === 'terms') {
      return `{"id":"${col.columnId}","enabled":true,"type":"terms","params":{"field":"${col.sourceField}","size":10}}`;
    }
    // metric aggs
    const metricType = col.operationType === 'count' ? 'count' : col.operationType;
    if (col.operationType === 'count') {
      return `{"id":"${col.columnId}","enabled":true,"type":"count","params":{}}`;
    }
    return `{"id":"${col.columnId}","enabled":true,"type":"${metricType}","params":{"field":"${col.sourceField}"}}`;
  });
  return `esaggs index="${indexId}" aggs="[${aggs.join(',')}]"`;
}

export const xyVisualization: Visualization<XYVisualizationState> = {
  id: 'lnsXY',
  label: 'XY Chart',
  icon: 'visBarVertical',

  getInitialState(layerId: string): XYVisualizationState {
    return {
      type: 'lnsXY',
      preferredSeriesType: 'bar',
      layers: [
        {
          layerId,
          seriesType: 'bar',
          xAccessor: undefined,
          yAccessors: [],
          splitAccessor: undefined,
        } as XYLayerConfig,
      ],
      legend: { isVisible: true, position: 'right' },
      valueLabels: 'hide',
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const dateCols = columns.filter(c => c.operationType === 'date_histogram' || c.dataType === 'date');
    const termsCols = columns.filter(c => c.operationType === 'terms');
    const metricCols = columns.filter(c => !c.isBucketed);
    const suggestions: Suggestion[] = [];

    if (dateCols.length > 0 && metricCols.length > 0) {
      const xAccessor = dateCols[0].columnId;
      const yAccessors = metricCols.map(c => c.columnId);
      suggestions.push({
        title: 'Line chart',
        score: 0.8,
        visualizationType: 'lnsXY',
        visualizationState: {
          type: 'lnsXY',
          preferredSeriesType: 'line',
          layers: [{ layerId, seriesType: 'line', xAccessor, yAccessors }],
          legend: { isVisible: true, position: 'right' },
          valueLabels: 'hide',
        },
      });
    }

    if (termsCols.length > 0 && metricCols.length > 0) {
      const xAccessor = termsCols[0].columnId;
      const yAccessors = metricCols.map(c => c.columnId);
      suggestions.push({
        title: 'Bar chart',
        score: 0.7,
        visualizationType: 'lnsXY',
        visualizationState: {
          type: 'lnsXY',
          preferredSeriesType: 'bar',
          layers: [{ layerId, seriesType: 'bar', xAccessor, yAccessors }],
          legend: { isVisible: true, position: 'right' },
          valueLabels: 'hide',
        },
      });
    }

    return suggestions;
  },

  toExpression(state: XYVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const layer = state.layers[0];
    if (!layer) return null;
    const esaggs = buildEsaggsExpression(datasource);
    const seriesType = layer.seriesType ?? state.preferredSeriesType;
    const xAccessor = layer.xAccessor ? ` xAccessor="${layer.xAccessor}"` : '';
    const yAccessors = layer.yAccessors.length
      ? ` yAccessors="${layer.yAccessors.join(',')}"`
      : '';
    const splitAccessor = layer.splitAccessor
      ? ` splitAccessor="${layer.splitAccessor}"`
      : '';
    return `${esaggs} | lens_xy_chart seriesType="${seriesType}"${xAccessor}${yAccessors}${splitAccessor}`;
  },
};

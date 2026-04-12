import type {
  Visualization,
  HeatmapVisualizationState,
  DatasourceState,
  Suggestion,
  SuggestionContext,
} from '../../types';

function buildEsaggsExpression(datasource: DatasourceState): string {
  const layer = datasource.layers[0];
  if (!layer) return '';
  const indexId = layer.indexPatternId ?? '';
  const aggs = layer.columns.map(col => {
    if (col.operationType === 'date_histogram') {
      return `{"id":"${col.columnId}","enabled":true,"type":"date_histogram","params":{"field":"${col.sourceField}","calendar_interval":"auto"}}`;
    }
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

export const heatmapVisualization: Visualization<HeatmapVisualizationState> = {
  id: 'lnsHeatmap',
  label: 'Heatmap',
  icon: 'heatmap',

  getInitialState(layerId: string): HeatmapVisualizationState {
    return {
      type: 'lnsHeatmap',
      layerId,
      xAccessor: undefined,
      yAccessor: undefined,
      valueAccessor: undefined,
      gridConfig: { isCellLabelVisible: false },
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;
    const bucketCols = columns.filter(c => c.isBucketed);
    const metricCols = columns.filter(c => !c.isBucketed);

    // Two buckets + metric: score 0.5
    if (bucketCols.length >= 2 && metricCols.length > 0) {
      return [
        {
          title: 'Heatmap',
          score: 0.5,
          visualizationType: 'lnsHeatmap',
          visualizationState: {
            type: 'lnsHeatmap',
            layerId,
            xAccessor: bucketCols[0].columnId,
            yAccessor: bucketCols[1].columnId,
            valueAccessor: metricCols[0].columnId,
            gridConfig: { isCellLabelVisible: false },
          },
        },
      ];
    }

    return [];
  },

  toExpression(state: HeatmapVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    const xAccessor = state.xAccessor ? ` xAccessor="${state.xAccessor}"` : '';
    const yAccessor = state.yAccessor ? ` yAccessor="${state.yAccessor}"` : '';
    const valueAccessor = state.valueAccessor ? ` valueAccessor="${state.valueAccessor}"` : '';
    const cellLabels = state.gridConfig?.isCellLabelVisible ? ' isCellLabelVisible="true"' : '';
    return `${esaggs} | lens_heatmap${xAccessor}${yAccessor}${valueAccessor}${cellLabels}`;
  },
};

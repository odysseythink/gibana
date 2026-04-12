import type {
  Visualization,
  DatatableVisualizationState,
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

export const datatableVisualization: Visualization<DatatableVisualizationState> = {
  id: 'lnsDatatable',
  label: 'Table',
  icon: 'visTable',

  getInitialState(layerId: string): DatatableVisualizationState {
    return {
      type: 'lnsDatatable',
      layerId,
      columns: [],
      sortingColumnId: undefined,
      sortingDirection: 'asc',
    };
  },

  getSuggestions(context: SuggestionContext): Suggestion[] {
    const { columns, layerId } = context;

    // Datatable always suggests with low priority — it can represent any column set
    if (columns.length === 0) return [];

    return [
      {
        title: 'Table',
        score: 0.3,
        visualizationType: 'lnsDatatable',
        visualizationState: {
          type: 'lnsDatatable',
          layerId,
          columns: columns.map(col => ({ columnId: col.columnId })),
          sortingDirection: 'asc',
        },
      },
    ];
  },

  toExpression(state: DatatableVisualizationState, datasource: DatasourceState): string | null {
    if (!datasource.layers.length) return null;
    const esaggs = buildEsaggsExpression(datasource);
    return `${esaggs} | lens_datatable`;
  },
};

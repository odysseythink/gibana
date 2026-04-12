import type { LensState, VisualizationType, VisualizationState, DatasourceState } from '../types';

export function createInitialState(): LensState {
  return {
    datasourceState: { layers: [] },
    visualizationState: { type: 'lnsXY', preferredSeriesType: 'bar', layers: [] } as any,
    query: { language: 'kuery', query: '' },
    filters: [],
  };
}

export type LensAction =
  | { type: 'SET_VISUALIZATION_TYPE'; vizType: VisualizationType; state: VisualizationState }
  | { type: 'UPDATE_VISUALIZATION'; state: VisualizationState }
  | { type: 'UPDATE_DATASOURCE'; state: DatasourceState }
  | { type: 'SET_QUERY'; query: LensState['query'] }
  | { type: 'SET_FILTERS'; filters: LensState['filters'] }
  | { type: 'LOAD_STATE'; state: LensState };

export function lensReducer(state: LensState, action: LensAction): LensState {
  switch (action.type) {
    case 'SET_VISUALIZATION_TYPE':
      return { ...state, visualizationState: action.state };
    case 'UPDATE_VISUALIZATION':
      return { ...state, visualizationState: action.state };
    case 'UPDATE_DATASOURCE':
      return { ...state, datasourceState: action.state };
    case 'SET_QUERY':
      return { ...state, query: action.query };
    case 'SET_FILTERS':
      return { ...state, filters: action.filters };
    case 'LOAD_STATE':
      return action.state;
    default:
      return state;
  }
}

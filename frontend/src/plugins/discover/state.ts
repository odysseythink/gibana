import { Filter } from './urlState';

export interface DiscoverState {
  dataViewId: string | null;
  query: string;
  filters: Filter[];
  timeRange: { from: string; to: string };
  columns: string[];
  sort: Array<[string, 'asc' | 'desc']>;
  interval: string;
}

export const defaultState: DiscoverState = {
  dataViewId: null,
  query: '',
  filters: [],
  timeRange: { from: 'now-15m', to: 'now' },
  columns: ['_source'],
  sort: [],
  interval: 'auto',
};

export type DiscoverAction =
  | { type: 'SET_DATA_VIEW'; id: string }
  | { type: 'SET_QUERY'; query: string }
  | { type: 'SET_TIME_RANGE'; range: { from: string; to: string } }
  | { type: 'ADD_FILTER'; filter: Filter }
  | { type: 'REMOVE_FILTER'; index: number }
  | { type: 'TOGGLE_COLUMN'; field: string }
  | { type: 'SET_SORT'; sort: Array<[string, 'asc' | 'desc']> };

export function reduce(state: DiscoverState, action: DiscoverAction): DiscoverState {
  switch (action.type) {
    case 'SET_DATA_VIEW':
      return { ...state, dataViewId: action.id, columns: ['_source'], filters: [], sort: [] };
    case 'SET_QUERY':
      return { ...state, query: action.query };
    case 'SET_TIME_RANGE':
      return { ...state, timeRange: action.range };
    case 'ADD_FILTER':
      return { ...state, filters: [...state.filters, action.filter] };
    case 'REMOVE_FILTER':
      return { ...state, filters: state.filters.filter((_, i) => i !== action.index) };
    case 'TOGGLE_COLUMN': {
      const cols = state.columns.filter(c => c !== '_source');
      return {
        ...state,
        columns: cols.includes(action.field)
          ? cols.filter(c => c !== action.field)
          : [...cols, action.field],
      };
    }
    case 'SET_SORT':
      return { ...state, sort: action.sort };
    default:
      return state;
  }
}

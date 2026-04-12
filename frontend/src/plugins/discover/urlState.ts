import rison from 'rison-node';

export interface GlobalState {
  time?: { from: string; to: string };
  refreshInterval?: { pause: boolean; value: number };
}

export interface AppState {
  query?: string;
  filters?: Filter[];
  columns?: string[];
  index?: string;
  sort?: Array<[string, 'asc' | 'desc']>;
}

export interface Filter {
  field: string;
  operator: 'is' | 'is_not' | 'exists' | 'not_exists' | 'is_one_of' | 'range';
  value?: any;
  disabled?: boolean;
}

export function encodeState(state: any): string {
  try {
    return rison.encode(state);
  } catch {
    return '';
  }
}

export function decodeState<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return rison.decode(value) as T;
  } catch {
    return null;
  }
}

export function parseSearchParams(search: string): { g: GlobalState | null; a: AppState | null } {
  const params = new URLSearchParams(search);
  return {
    g: decodeState<GlobalState>(params.get('_g')),
    a: decodeState<AppState>(params.get('_a')),
  };
}

export function buildSearchString(g: GlobalState, a: AppState): string {
  const params = new URLSearchParams();
  params.set('_g', encodeState(g));
  params.set('_a', encodeState(a));
  return params.toString();
}

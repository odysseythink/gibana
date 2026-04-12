import type { Query, Filter, TimeRange, RefreshInterval } from '../data/types';

export type { Query, Filter, TimeRange, RefreshInterval };

export interface SearchBarProps {
  query?: Query;
  onQueryChange?: (query: Query) => void;
  onQuerySubmit?: (payload: { query: Query; dateRange: TimeRange }) => void;
  filters?: Filter[];
  onFiltersUpdated?: (filters: Filter[]) => void;
  dateRangeFrom?: string;
  dateRangeTo?: string;
  onTimeChange?: (timeRange: TimeRange) => void;
  onRefreshChange?: (refreshInterval: RefreshInterval) => void;
  isRefreshPaused?: boolean;
  refreshInterval?: number;
  showQueryInput?: boolean;
  showFilterBar?: boolean;
  showDatePicker?: boolean;
  dataViewId?: string;
  onDataViewChange?: (id: string) => void;
  isLoading?: boolean;
}

export interface QueryStringInputProps {
  query: Query;
  onChange: (query: Query) => void;
  onSubmit: (query: Query) => void;
  placeholder?: string;
  isLoading?: boolean;
}

export interface FilterBarProps {
  filters: Filter[];
  onFiltersUpdated: (filters: Filter[]) => void;
}

export interface DatePickerProps {
  from: string;
  to: string;
  onTimeChange: (timeRange: TimeRange) => void;
  isPaused?: boolean;
  refreshInterval?: number;
  onRefreshChange?: (refreshInterval: RefreshInterval) => void;
  isLoading?: boolean;
}

export interface DataViewPickerProps {
  dataViewId?: string;
  onChange: (id: string) => void;
}

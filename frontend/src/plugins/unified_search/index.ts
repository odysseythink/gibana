import type { PluginDefinition } from '../../core/plugin-types';

export const unifiedSearchPlugin: PluginDefinition = {
  id: 'unified_search',
  title: 'Unified Search',
  dependencies: ['data'],
  setup: () => ({}),
  start: () => ({}),
};

// Re-export public components
export { SearchBar } from './search_bar';
export { QueryStringInput } from './query_string_input';
export { FilterBar } from './filter_bar';
export { FilterEditor } from './filter_editor';
export { DatePicker } from './date_picker';
export { DataViewPicker } from './dataview_picker';
export type {
  SearchBarProps,
  QueryStringInputProps,
  FilterBarProps,
  DatePickerProps,
  DataViewPickerProps,
} from './types';

import type { PluginDefinition, CoreSetup, CoreStart } from '../../core/plugin-types';
import { QueryService } from './query/query_service';
import { SearchService } from './search/search_service';
import { FieldFormatRegistry } from './field_formats';

export interface DataPluginSetup {
  query: QueryService;
  search: SearchService;
  fieldFormats: FieldFormatRegistry;
}

export interface DataPluginStart {
  query: QueryService;
  search: SearchService;
  fieldFormats: FieldFormatRegistry;
}

const queryService = new QueryService();
let searchService: SearchService;
const fieldFormats = new FieldFormatRegistry();

export const dataPlugin: PluginDefinition<DataPluginSetup, DataPluginStart> = {
  id: 'data',
  title: 'Data',
  dependencies: ['expressions'],
  setup(core: CoreSetup) {
    searchService = new SearchService(core.http);
    return { query: queryService, search: searchService, fieldFormats };
  },
  start(core: CoreStart) {
    return { query: queryService, search: searchService, fieldFormats };
  },
};

// Re-export all public APIs
export { QueryService } from './query/query_service';
export { SearchService } from './search/search_service';
export { SearchSource } from './search/search_source';
export { AggConfigs } from './search/agg_configs';
export { FilterManager } from './query/filter_manager';
export { TimeFilter } from './query/timefilter';
export { FieldFormatRegistry } from './field_formats';
export { tabifyAggResponse } from './search/tabify';
export * from './types';

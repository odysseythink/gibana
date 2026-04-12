import { FilterManager } from './filter_manager';
import { TimeFilter } from './timefilter';
import { QueryStringManager } from './query_string';
import { QueryState } from '../types';

export class QueryService {
  public readonly filterManager: FilterManager;
  public readonly timefilter: TimeFilter;
  public readonly queryString: QueryStringManager;

  constructor() {
    this.filterManager = new FilterManager();
    this.timefilter = new TimeFilter();
    this.queryString = new QueryStringManager();
  }

  getState(): QueryState {
    return {
      query: this.queryString.getQuery(),
      filters: this.filterManager.getFilters(),
      time: this.timefilter.getTime(),
      refreshInterval: this.timefilter.getRefreshInterval(),
    };
  }

  clearAll(): void {
    this.queryString.clearQuery();
    this.filterManager.removeAll();
    this.timefilter.setTime({ from: 'now-15m', to: 'now' });
    this.timefilter.setRefreshInterval({ pause: true, value: 0 });
  }
}

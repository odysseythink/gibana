import { Filter, FilterStateStore } from '../types';

export class FilterManager {
  private appFilters: Filter[] = [];
  private globalFilters: Filter[] = [];
  private subscribers: (() => void)[] = [];

  /** Returns all filters: global first, then app. */
  getFilters(): Filter[] {
    return [...this.globalFilters, ...this.appFilters];
  }

  getAppFilters(): Filter[] {
    return [...this.appFilters];
  }

  getGlobalFilters(): Filter[] {
    return [...this.globalFilters];
  }

  /**
   * Replaces all filters. Splits into app vs global by $state.store.
   * Filters without a $state default to app.
   */
  setFilters(filters: Filter[]): void {
    this.appFilters = filters.filter(
      (f) => !f.$state || f.$state.store !== FilterStateStore.GLOBAL_STATE
    );
    this.globalFilters = filters.filter(
      (f) => f.$state?.store === FilterStateStore.GLOBAL_STATE
    );
    this.notify();
  }

  /**
   * Adds filters. When global is true, adds to globalFilters; otherwise appFilters.
   * Accepts a single filter or an array.
   */
  addFilters(filters: Filter | Filter[], global = false): void {
    const toAdd = Array.isArray(filters) ? filters : [filters];
    if (global) {
      this.globalFilters = [...this.globalFilters, ...toAdd];
    } else {
      this.appFilters = [...this.appFilters, ...toAdd];
    }
    this.notify();
  }

  removeFilter(filter: Filter): void {
    this.appFilters = this.appFilters.filter((f) => f !== filter);
    this.globalFilters = this.globalFilters.filter((f) => f !== filter);
    this.notify();
  }

  removeAll(): void {
    this.appFilters = [];
    this.globalFilters = [];
    this.notify();
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.push(fn);
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== fn);
    };
  }

  private notify(): void {
    this.subscribers.forEach((fn) => fn());
  }
}

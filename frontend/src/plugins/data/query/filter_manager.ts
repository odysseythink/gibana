import { Filter } from '../types';

export class FilterManager {
  private filters: Filter[] = [];
  private subscribers: (() => void)[] = [];

  getFilters(): Filter[] {
    return [...this.filters];
  }

  setFilters(filters: Filter[]): void {
    this.filters = [...filters];
    this.notify();
  }

  addFilters(filters: Filter | Filter[]): void {
    const toAdd = Array.isArray(filters) ? filters : [filters];
    this.filters = [...this.filters, ...toAdd];
    this.notify();
  }

  removeFilter(filter: Filter): void {
    this.filters = this.filters.filter((f) => f !== filter);
    this.notify();
  }

  removeAll(): void {
    this.filters = [];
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

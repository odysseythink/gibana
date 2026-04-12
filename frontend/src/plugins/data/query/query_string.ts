import { Query } from '../types';

export class QueryStringManager {
  private query: Query = { language: 'kuery', query: '' };
  private subscribers: (() => void)[] = [];

  getQuery(): Query {
    return { ...this.query };
  }

  setQuery(query: Query): void {
    this.query = { ...query };
    this.subscribers.forEach((fn) => fn());
  }

  getDefaultQuery(): Query {
    return { language: 'kuery', query: '' };
  }

  clearQuery(): void {
    this.setQuery(this.getDefaultQuery());
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.push(fn);
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== fn);
    };
  }
}

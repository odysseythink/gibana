import { TimeRange, RefreshInterval } from '../types';

export class TimeFilter {
  private time: TimeRange = { from: 'now-15m', to: 'now' };
  private refreshInterval: RefreshInterval = { pause: true, value: 0 };
  private timeSubscribers: (() => void)[] = [];
  private refreshSubscribers: (() => void)[] = [];

  getTime(): TimeRange {
    return { ...this.time };
  }

  setTime(time: TimeRange): void {
    this.time = { ...time };
    this.timeSubscribers.forEach((fn) => fn());
  }

  getRefreshInterval(): RefreshInterval {
    return { ...this.refreshInterval };
  }

  setRefreshInterval(interval: RefreshInterval): void {
    this.refreshInterval = { ...interval };
    this.refreshSubscribers.forEach((fn) => fn());
  }

  subscribeToTimeChange(fn: () => void): () => void {
    this.timeSubscribers.push(fn);
    return () => {
      this.timeSubscribers = this.timeSubscribers.filter((s) => s !== fn);
    };
  }

  subscribeToRefreshIntervalChange(fn: () => void): () => void {
    this.refreshSubscribers.push(fn);
    return () => {
      this.refreshSubscribers = this.refreshSubscribers.filter((s) => s !== fn);
    };
  }
}

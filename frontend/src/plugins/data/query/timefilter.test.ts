import { describe, it, expect, vi } from 'vitest';
import { TimeFilter } from './timefilter';

describe('TimeFilter', () => {
  it('has default time range (now-15m to now)', () => {
    const tf = new TimeFilter();
    expect(tf.getTime()).toEqual({ from: 'now-15m', to: 'now' });
  });

  it('sets time range', () => {
    const tf = new TimeFilter();
    tf.setTime({ from: 'now-1h', to: 'now' });
    expect(tf.getTime()).toEqual({ from: 'now-1h', to: 'now' });
  });

  it('manages refresh interval (default pause:true, value:0)', () => {
    const tf = new TimeFilter();
    expect(tf.getRefreshInterval()).toEqual({ pause: true, value: 0 });
    tf.setRefreshInterval({ pause: false, value: 5000 });
    expect(tf.getRefreshInterval()).toEqual({ pause: false, value: 5000 });
  });

  it('notifies on time change', () => {
    const tf = new TimeFilter();
    const handler = vi.fn();
    const unsubscribe = tf.subscribeToTimeChange(handler);
    tf.setTime({ from: 'now-30m', to: 'now' });
    expect(handler).toHaveBeenCalledTimes(1);
    unsubscribe();
    tf.setTime({ from: 'now-1h', to: 'now' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('notifies on refresh interval change', () => {
    const tf = new TimeFilter();
    const handler = vi.fn();
    const unsubscribe = tf.subscribeToRefreshIntervalChange(handler);
    tf.setRefreshInterval({ pause: false, value: 10000 });
    expect(handler).toHaveBeenCalledTimes(1);
    unsubscribe();
    tf.setRefreshInterval({ pause: true, value: 0 });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

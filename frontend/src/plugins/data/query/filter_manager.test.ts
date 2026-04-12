import { describe, it, expect, vi } from 'vitest';
import { FilterManager } from './filter_manager';
import { Filter, FilterStateStore } from '../types';

function makeAppFilter(key: string): Filter {
  return {
    meta: { key, type: 'phrase' },
    $state: { store: FilterStateStore.APP_STATE },
  };
}

function makeGlobalFilter(key: string): Filter {
  return {
    meta: { key, type: 'phrase' },
    $state: { store: FilterStateStore.GLOBAL_STATE },
  };
}

describe('FilterManager', () => {
  it('starts with empty filters', () => {
    const fm = new FilterManager();
    expect(fm.getFilters()).toEqual([]);
    expect(fm.getAppFilters()).toEqual([]);
    expect(fm.getGlobalFilters()).toEqual([]);
  });

  it('adds app filters', () => {
    const fm = new FilterManager();
    const f1 = makeAppFilter('status');
    const f2 = makeAppFilter('level');
    fm.addFilters([f1, f2]);
    expect(fm.getAppFilters()).toEqual([f1, f2]);
    expect(fm.getGlobalFilters()).toEqual([]);
    expect(fm.getFilters()).toEqual([f1, f2]);
  });

  it('adds global filters', () => {
    const fm = new FilterManager();
    const g1 = makeGlobalFilter('env');
    fm.addFilters([g1], true);
    expect(fm.getGlobalFilters()).toEqual([g1]);
    expect(fm.getAppFilters()).toEqual([]);
    // global filters come first in getFilters()
    expect(fm.getFilters()).toEqual([g1]);
  });

  it('removes a filter', () => {
    const fm = new FilterManager();
    const f1 = makeAppFilter('status');
    const g1 = makeGlobalFilter('env');
    fm.addFilters([f1]);
    fm.addFilters([g1], true);
    fm.removeFilter(f1);
    expect(fm.getAppFilters()).toEqual([]);
    expect(fm.getGlobalFilters()).toEqual([g1]);
    fm.removeFilter(g1);
    expect(fm.getGlobalFilters()).toEqual([]);
  });

  it('removes all filters', () => {
    const fm = new FilterManager();
    fm.addFilters([makeAppFilter('a'), makeAppFilter('b')]);
    fm.addFilters([makeGlobalFilter('c')], true);
    fm.removeAll();
    expect(fm.getFilters()).toEqual([]);
    expect(fm.getAppFilters()).toEqual([]);
    expect(fm.getGlobalFilters()).toEqual([]);
  });

  it('notifies subscribers on change', () => {
    const fm = new FilterManager();
    const cb = vi.fn();
    fm.subscribe(cb);
    fm.addFilters([makeAppFilter('x')]);
    expect(cb).toHaveBeenCalledTimes(1);
    fm.removeAll();
    expect(cb).toHaveBeenCalledTimes(2);
  });

  it('setFilters replaces all existing and splits by $state.store', () => {
    const fm = new FilterManager();
    // Seed with existing filters
    fm.addFilters([makeAppFilter('old')]);
    fm.addFilters([makeGlobalFilter('old-global')], true);

    const newApp = makeAppFilter('new-app');
    const newGlobal = makeGlobalFilter('new-global');
    fm.setFilters([newApp, newGlobal]);

    expect(fm.getAppFilters()).toEqual([newApp]);
    expect(fm.getGlobalFilters()).toEqual([newGlobal]);
    expect(fm.getFilters()).toEqual([newGlobal, newApp]);
  });
});

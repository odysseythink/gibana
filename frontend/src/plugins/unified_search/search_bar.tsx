import React, { useState, useCallback } from 'react';
import { EuiFlexGroup, EuiFlexItem } from '@elastic/eui';
import type { SearchBarProps } from './types';
import type { Query, TimeRange } from '../data/types';
import { QueryStringInput } from './query_string_input';
import { FilterBar } from './filter_bar';
import { DatePicker } from './date_picker';

const DEFAULT_QUERY: Query = { language: 'kuery', query: '' };
const DEFAULT_FROM = 'now-15m';
const DEFAULT_TO = 'now';

export function SearchBar({
  query: externalQuery,
  onQueryChange,
  onQuerySubmit,
  filters = [],
  onFiltersUpdated,
  dateRangeFrom = DEFAULT_FROM,
  dateRangeTo = DEFAULT_TO,
  onTimeChange,
  onRefreshChange,
  isRefreshPaused,
  refreshInterval,
  showQueryInput = true,
  showFilterBar = true,
  showDatePicker = true,
  dataViewId,
  onDataViewChange,
  isLoading,
}: SearchBarProps) {
  const [internalQuery, setInternalQuery] = useState<Query>(externalQuery ?? DEFAULT_QUERY);
  const [currentFrom, setCurrentFrom] = useState(dateRangeFrom);
  const [currentTo, setCurrentTo] = useState(dateRangeTo);

  const effectiveQuery = externalQuery ?? internalQuery;

  const handleQueryChange = useCallback(
    (q: Query) => {
      setInternalQuery(q);
      onQueryChange?.(q);
    },
    [onQueryChange]
  );

  const handleQuerySubmit = useCallback(
    (q: Query) => {
      setInternalQuery(q);
      onQueryChange?.(q);
      onQuerySubmit?.({ query: q, dateRange: { from: currentFrom, to: currentTo } });
    },
    [onQueryChange, onQuerySubmit, currentFrom, currentTo]
  );

  const handleTimeChange = useCallback(
    (timeRange: TimeRange) => {
      setCurrentFrom(timeRange.from);
      setCurrentTo(timeRange.to);
      onTimeChange?.(timeRange);
      onQuerySubmit?.({ query: effectiveQuery, dateRange: timeRange });
    },
    [onTimeChange, onQuerySubmit, effectiveQuery]
  );

  return (
    <div data-test-subj="searchBar">
      <EuiFlexGroup gutterSize="s" responsive={false} alignItems="center">
        {showQueryInput && (
          <EuiFlexItem grow>
            <QueryStringInput
              query={effectiveQuery}
              onChange={handleQueryChange}
              onSubmit={handleQuerySubmit}
              isLoading={isLoading}
            />
          </EuiFlexItem>
        )}
        {showDatePicker && (
          <EuiFlexItem grow={false}>
            <DatePicker
              from={currentFrom}
              to={currentTo}
              onTimeChange={handleTimeChange}
              isPaused={isRefreshPaused}
              refreshInterval={refreshInterval}
              onRefreshChange={onRefreshChange}
              isLoading={isLoading}
            />
          </EuiFlexItem>
        )}
      </EuiFlexGroup>
      {showFilterBar && (
        <EuiFlexGroup gutterSize="xs" style={{ marginTop: 4 }}>
          <EuiFlexItem>
            <FilterBar
              filters={filters}
              onFiltersUpdated={onFiltersUpdated ?? (() => {})}
            />
          </EuiFlexItem>
        </EuiFlexGroup>
      )}
    </div>
  );
}

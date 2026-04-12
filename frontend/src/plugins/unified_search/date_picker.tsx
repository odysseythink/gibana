import React, { useCallback } from 'react';
import { EuiSuperDatePicker } from '@elastic/eui';
import type { DatePickerProps } from './types';
import type { TimeRange, RefreshInterval } from '../data/types';

export function DatePicker({
  from,
  to,
  onTimeChange,
  isPaused,
  refreshInterval,
  onRefreshChange,
  isLoading,
}: DatePickerProps) {
  const handleTimeChange = useCallback(
    (event: { start: string; end: string; isInvalid?: boolean }) => {
      if (event.isInvalid) return;
      const timeRange: TimeRange = { from: event.start, to: event.end };
      onTimeChange(timeRange);
    },
    [onTimeChange]
  );

  const handleRefreshChange = useCallback(
    (event: { isPaused: boolean; refreshInterval: number }) => {
      if (onRefreshChange) {
        const interval: RefreshInterval = {
          pause: event.isPaused,
          value: event.refreshInterval,
        };
        onRefreshChange(interval);
      }
    },
    [onRefreshChange]
  );

  return (
    <EuiSuperDatePicker
      start={from}
      end={to}
      onTimeChange={handleTimeChange}
      isPaused={isPaused ?? true}
      refreshInterval={refreshInterval ?? 0}
      onRefreshChange={handleRefreshChange}
      isLoading={isLoading}
      data-test-subj="datePicker"
    />
  );
}

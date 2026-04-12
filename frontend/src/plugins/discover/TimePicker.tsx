import React from 'react';
import { EuiSuperDatePicker } from '@elastic/eui';

interface TimePickerProps {
  value: { from: string; to: string };
  onChange: (range: { from: string; to: string }) => void;
}

export function TimePicker({ value, onChange }: TimePickerProps) {
  return (
    <EuiSuperDatePicker
      start={value.from}
      end={value.to}
      onTimeChange={({ start, end }) => onChange({ from: start, to: end })}
      showUpdateButton={false}
      isAutoRefreshOnly={false}
      width="auto"
    />
  );
}

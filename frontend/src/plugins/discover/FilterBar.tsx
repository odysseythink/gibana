import React from 'react';
import { EuiFlexGroup, EuiFlexItem, EuiText } from '@elastic/eui';
import { Filter } from './urlState';
import { FilterPill } from './FilterPill';

interface FilterBarProps {
  filters: Filter[];
  onRemove: (index: number) => void;
}

export function FilterBar({ filters, onRemove }: FilterBarProps) {
  if (filters.length === 0) {
    return null;
  }
  return (
    <EuiFlexGroup gutterSize="xs" alignItems="center" wrap>
      <EuiFlexItem grow={false}>
        <EuiText size="xs" color="subdued">
          Filters:
        </EuiText>
      </EuiFlexItem>
      {filters.map((f, i) => (
        <EuiFlexItem key={i} grow={false}>
          <FilterPill filter={f} onRemove={() => onRemove(i)} />
        </EuiFlexItem>
      ))}
    </EuiFlexGroup>
  );
}

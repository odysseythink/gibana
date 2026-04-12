import React from 'react';
import { EuiBadge } from '@elastic/eui';
import { Filter } from './urlState';

interface FilterPillProps {
  filter: Filter;
  onRemove: () => void;
}

export function FilterPill({ filter, onRemove }: FilterPillProps) {
  const label = describeFilter(filter);
  return (
    <EuiBadge
      color={filter.disabled ? 'hollow' : 'primary'}
      iconType="cross"
      iconSide="right"
      iconOnClick={onRemove}
      iconOnClickAriaLabel="Remove filter"
      onClick={() => {}}
      onClickAriaLabel="Edit filter"
      style={{ marginRight: 4 }}
    >
      {label}
    </EuiBadge>
  );
}

function describeFilter(f: Filter): string {
  switch (f.operator) {
    case 'is':
      return `${f.field}: ${f.value}`;
    case 'is_not':
      return `NOT ${f.field}: ${f.value}`;
    case 'exists':
      return `${f.field} exists`;
    case 'not_exists':
      return `${f.field} does not exist`;
    case 'is_one_of':
      return `${f.field} in [${(f.value as string[]).join(', ')}]`;
    case 'range':
      return `${f.field} range`;
    default:
      return f.field;
  }
}

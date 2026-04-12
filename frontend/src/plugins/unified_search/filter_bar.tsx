import React, { useState, useCallback } from 'react';
import { EuiBadge, EuiFlexGroup, EuiFlexItem, EuiButtonEmpty } from '@elastic/eui';
import type { FilterBarProps } from './types';
import type { Filter } from '../data/types';
import { FilterEditor } from './filter_editor';

function filterLabel(filter: Filter): string {
  const { key, type, value, alias } = filter.meta;
  if (alias) return alias;
  if (!key) return 'filter';
  if (type === 'exists' || type === 'not_exists') {
    return `${key} ${type === 'not_exists' ? 'does not exist' : 'exists'}`;
  }
  if (value !== undefined && value !== null) {
    return `${key}: ${value}`;
  }
  return key;
}

export function FilterBar({ filters, onFiltersUpdated }: FilterBarProps) {
  const [editorOpen, setEditorOpen] = useState(false);

  const removeFilter = useCallback(
    (index: number) => {
      const updated = filters.filter((_, i) => i !== index);
      onFiltersUpdated(updated);
    },
    [filters, onFiltersUpdated]
  );

  const toggleDisabled = useCallback(
    (index: number) => {
      const updated = filters.map((f, i) => {
        if (i !== index) return f;
        return { ...f, meta: { ...f.meta, disabled: !f.meta.disabled } };
      });
      onFiltersUpdated(updated);
    },
    [filters, onFiltersUpdated]
  );

  const handleAddFilter = useCallback(
    (filter: Filter) => {
      onFiltersUpdated([...filters, filter]);
      setEditorOpen(false);
    },
    [filters, onFiltersUpdated]
  );

  return (
    <>
      <EuiFlexGroup gutterSize="xs" wrap responsive={false} alignItems="center" data-test-subj="filterBar">
        {filters.map((filter, index) => {
          const label = filterLabel(filter);
          const isDisabled = filter.meta.disabled ?? false;
          return (
            <EuiFlexItem grow={false} key={index}>
              <EuiBadge
                color={isDisabled ? 'hollow' : 'default'}
                onClick={() => toggleDisabled(index)}
                onClickAriaLabel={`Toggle filter: ${label}`}
                iconType="cross"
                iconSide="right"
                iconOnClick={() => removeFilter(index)}
                iconOnClickAriaLabel={`Remove filter: ${label}`}
                data-test-subj={`filter-badge-${index}`}
              >
                {filter.meta.negate ? `NOT ${label}` : label}
              </EuiBadge>
            </EuiFlexItem>
          );
        })}
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty
            size="xs"
            iconType="plusInCircle"
            onClick={() => setEditorOpen(true)}
            data-test-subj="addFilterButton"
          >
            Add filter
          </EuiButtonEmpty>
        </EuiFlexItem>
      </EuiFlexGroup>
      {editorOpen && (
        <FilterEditor
          onAdd={handleAddFilter}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </>
  );
}

import React, { useState, useCallback } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import type { Filter, FilterOperator } from '../data/types';
import { FilterStateStore } from '../data/types';

interface FilterEditorProps {
  onAdd: (filter: Filter) => void;
  onClose: () => void;
  initialFilter?: Filter;
}

const OPERATOR_OPTIONS: Array<{ value: FilterOperator; text: string }> = [
  { value: 'is', text: 'is' },
  { value: 'is_not', text: 'is not' },
  { value: 'exists', text: 'exists' },
  { value: 'not_exists', text: 'does not exist' },
  { value: 'is_one_of', text: 'is one of' },
  { value: 'range', text: 'range' },
];

function buildFilter(field: string, operator: FilterOperator, value: string): Filter {
  const meta = {
    key: field,
    type: operator,
    value: ['exists', 'not_exists'].includes(operator) ? undefined : value,
    disabled: false,
    negate: operator === 'is_not' || operator === 'not_exists',
  };

  let query: Record<string, unknown> | undefined;

  switch (operator) {
    case 'is':
      query = { match_phrase: { [field]: value } };
      break;
    case 'is_not':
      query = { match_phrase: { [field]: value } };
      break;
    case 'exists':
      query = { exists: { field } };
      break;
    case 'not_exists':
      query = { exists: { field } };
      break;
    case 'is_one_of': {
      const values = value.split(',').map((v) => v.trim()).filter(Boolean);
      query = { terms: { [field]: values } };
      break;
    }
    case 'range': {
      const parts = value.split(',').map((v) => v.trim());
      const rangeQuery: Record<string, string> = {};
      if (parts[0]) rangeQuery.gte = parts[0];
      if (parts[1]) rangeQuery.lte = parts[1];
      query = { range: { [field]: rangeQuery } };
      break;
    }
    default:
      query = { match_phrase: { [field]: value } };
  }

  return {
    meta,
    query,
    $state: { store: FilterStateStore.APP_STATE },
  };
}

export function FilterEditor({ onAdd, onClose, initialFilter }: FilterEditorProps) {
  const [field, setField] = useState(initialFilter?.meta.key ?? '');
  const [operator, setOperator] = useState<FilterOperator>(
    (initialFilter?.meta.type as FilterOperator) ?? 'is'
  );
  const [value, setValue] = useState(initialFilter?.meta.value ?? '');

  const valueNotNeeded = operator === 'exists' || operator === 'not_exists';

  const handleAdd = useCallback(() => {
    if (!field.trim()) return;
    const filter = buildFilter(field.trim(), operator, value);
    onAdd(filter);
  }, [field, operator, value, onAdd]);

  return (
    <EuiFlyout onClose={onClose} size="s" data-test-subj="filterEditor">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{initialFilter ? 'Edit filter' : 'Add filter'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm component="form">
          <EuiFormRow label="Field" fullWidth>
            <EuiFieldText
              value={field}
              onChange={(e) => setField(e.target.value)}
              placeholder="field.name"
              fullWidth
              data-test-subj="filterFieldInput"
            />
          </EuiFormRow>
          <EuiFormRow label="Operator" fullWidth>
            <EuiSelect
              options={OPERATOR_OPTIONS}
              value={operator}
              onChange={(e) => setOperator(e.target.value as FilterOperator)}
              fullWidth
              data-test-subj="filterOperatorSelect"
            />
          </EuiFormRow>
          {!valueNotNeeded && (
            <EuiFormRow
              label="Value"
              helpText={operator === 'is_one_of' ? 'Comma-separated values' : operator === 'range' ? 'min,max (either optional)' : undefined}
              fullWidth
            >
              <EuiFieldText
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="value"
                fullWidth
                data-test-subj="filterValueInput"
              />
            </EuiFormRow>
          )}
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={handleAdd}
              isDisabled={!field.trim()}
              data-test-subj="saveFilterButton"
            >
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}

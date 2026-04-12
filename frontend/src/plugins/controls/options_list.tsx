import React, { useState, useEffect, useCallback } from 'react';
import {
  EuiComboBox,
  EuiSelect,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiText,
} from '@elastic/eui';
import type { EuiComboBoxOptionOption } from '@elastic/eui';
import type { ControlConfig } from './types';
import type { Filter } from '../data/types';
import { http } from '../../services/http';

interface OptionsListProps {
  config: ControlConfig;
  chainFilters?: Filter[];
  onChange: (filters: Filter[]) => void;
}

interface BucketEntry {
  key: string | number;
  doc_count: number;
}

function buildFilter(
  config: ControlConfig,
  selected: Array<string | number>
): Filter[] {
  if (selected.length === 0) return [];

  const negate = config.options?.exclude ?? false;

  if (selected.length === 1) {
    return [
      {
        meta: {
          key: config.fieldName,
          type: 'phrase',
          alias: null,
          disabled: false,
          negate,
          index: config.dataViewId,
          controlledBy: config.id,
          params: { query: selected[0] },
          value: String(selected[0]),
        },
        query: { match_phrase: { [config.fieldName]: selected[0] } },
      },
    ];
  }

  return [
    {
      meta: {
        key: config.fieldName,
        type: 'phrases',
        alias: null,
        disabled: false,
        negate,
        index: config.dataViewId,
        controlledBy: config.id,
        params: selected,
        value: selected.join(', '),
      },
      query: {
        bool: {
          minimum_should_match: 1,
          should: selected.map((val) => ({ match_phrase: { [config.fieldName]: val } })),
        },
      },
    },
  ];
}

export function OptionsList({ config, chainFilters = [], onChange }: OptionsListProps) {
  const [options, setOptions] = useState<Array<EuiComboBoxOptionOption<string>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Array<EuiComboBoxOptionOption<string>>>([]);
  const [searchValue, setSearchValue] = useState('');

  const singleSelect = config.options?.singleSelect ?? false;
  const sortOrder = config.options?.sortOrder ?? 'desc';

  const fetchOptions = useCallback(
    async (search?: string) => {
      setLoading(true);
      setError(null);
      try {
        const termsAgg: Record<string, unknown> = {
          field: config.fieldName,
          size: 100,
          order: { _count: sortOrder },
        };

        if (search) {
          termsAgg.include = `.*${search}.*`;
        }

        const body: Record<string, unknown> = {
          aggs: {
            field_values: { terms: termsAgg },
          },
          size: 0,
        };

        if (chainFilters.length > 0) {
          body.query = { bool: { filter: chainFilters.map((f) => f.query).filter(Boolean) } };
        }

        const response = await http.fetch<{
          aggregations: { field_values: { buckets: BucketEntry[] } };
        }>(`/internal/search/es`, {
          method: 'POST',
          body: {
            params: {
              index: config.dataViewId,
              body,
            },
          },
        });

        const buckets = response.aggregations?.field_values?.buckets ?? [];
        setOptions(
          buckets.map((b) => ({
            label: String(b.key),
            value: String(b.key),
          }))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load options');
        setOptions([]);
      } finally {
        setLoading(false);
      }
    },
    [config.dataViewId, config.fieldName, sortOrder, chainFilters]
  );

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  const handleChange = useCallback(
    (newSelected: Array<EuiComboBoxOptionOption<string>>) => {
      setSelectedOptions(newSelected);
      const values = newSelected.map((o) => o.value ?? o.label);
      onChange(buildFilter(config, values));
    },
    [config, onChange]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchValue(value);
      fetchOptions(value);
    },
    [fetchOptions]
  );

  if (error) {
    return (
      <EuiFormRow label={config.title} data-test-subj={`controlGroup-control-${config.id}`}>
        <EuiText size="s" color="danger">
          {error}
        </EuiText>
      </EuiFormRow>
    );
  }

  if (singleSelect) {
    const selectOptions = [
      { value: '', text: `Select ${config.title}...` },
      ...options.map((o) => ({ value: o.value ?? o.label, text: o.label })),
    ];

    return (
      <EuiFormRow label={config.title} data-test-subj={`controlGroup-control-${config.id}`}>
        <EuiSelect
          id={`options-list-select-${config.id}`}
          options={selectOptions}
          value={selectedOptions[0]?.value ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              setSelectedOptions([]);
              onChange([]);
            } else {
              const opt = { label: val, value: val };
              setSelectedOptions([opt]);
              onChange(buildFilter(config, [val]));
            }
          }}
          isLoading={loading}
          data-test-subj={`optionsList-${config.id}`}
          aria-label={config.title}
        />
      </EuiFormRow>
    );
  }

  return (
    <EuiFormRow label={config.title} data-test-subj={`controlGroup-control-${config.id}`}>
      <EuiComboBox
        placeholder={`Filter by ${config.title}...`}
        options={options}
        selectedOptions={selectedOptions}
        onChange={handleChange}
        onSearchChange={handleSearchChange}
        searchValue={searchValue}
        isLoading={loading}
        isClearable
        data-test-subj={`optionsList-${config.id}`}
        aria-label={config.title}
      />
    </EuiFormRow>
  );
}

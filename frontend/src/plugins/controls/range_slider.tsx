import React, { useState, useEffect, useCallback } from 'react';
import {
  EuiDualRange,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiText,
} from '@elastic/eui';
import type { ControlConfig } from './types';
import type { Filter } from '../data/types';
import { http } from '../../services/http';

interface RangeSliderProps {
  config: ControlConfig;
  chainFilters?: Filter[];
  onChange: (filters: Filter[]) => void;
}

interface FieldStats {
  min: number;
  max: number;
}

export function RangeSlider({ config, chainFilters = [], onChange }: RangeSliderProps) {
  const [fieldStats, setFieldStats] = useState<FieldStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState<[string, string]>(['', '']);

  const minBound = config.options?.min ?? fieldStats?.min ?? 0;
  const maxBound = config.options?.max ?? fieldStats?.max ?? 100;
  const step = config.options?.step ?? 1;

  useEffect(() => {
    // If min/max are provided in options, skip the API call
    if (config.options?.min !== undefined && config.options?.max !== undefined) {
      setFieldStats({ min: config.options.min, max: config.options.max });
      setLoading(false);
      return;
    }

    const fetchFieldStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const body: Record<string, unknown> = {
          aggs: {
            field_min: { min: { field: config.fieldName } },
            field_max: { max: { field: config.fieldName } },
          },
          size: 0,
        };

        if (chainFilters.length > 0) {
          body.query = { bool: { filter: chainFilters.map((f) => f.query).filter(Boolean) } };
        }

        const response = await http.fetch<{ aggregations: { field_min: { value: number }; field_max: { value: number } } }>(
          `/internal/search/es`,
          {
            method: 'POST',
            body: {
              params: {
                index: config.dataViewId,
                body,
              },
            },
          }
        );

        const minVal = response.aggregations?.field_min?.value ?? 0;
        const maxVal = response.aggregations?.field_max?.value ?? 100;
        setFieldStats({ min: minVal, max: maxVal });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load field stats');
        setFieldStats({ min: 0, max: 100 });
      } finally {
        setLoading(false);
      }
    };

    fetchFieldStats();
  }, [config.dataViewId, config.fieldName, config.options?.min, config.options?.max, chainFilters]);

  const handleChange = useCallback(
    (newValue: [string | number, string | number]) => {
      const low = Number(newValue[0]);
      const high = Number(newValue[1]);
      setValue([String(low), String(high)]);

      const filters: Filter[] =
        newValue[0] === '' && newValue[1] === ''
          ? []
          : [
              {
                meta: {
                  key: config.fieldName,
                  type: 'range',
                  alias: `${config.title}: ${low} to ${high}`,
                  disabled: false,
                  negate: false,
                  index: config.dataViewId,
                  controlledBy: config.id,
                },
                query: {
                  range: {
                    [config.fieldName]: {
                      gte: low,
                      lte: high,
                    },
                  },
                },
              },
            ];

      onChange(filters);
    },
    [config, onChange]
  );

  if (loading) {
    return (
      <EuiFormRow label={config.title} data-test-subj={`controlGroup-control-${config.id}`}>
        <EuiLoadingSpinner size="m" />
      </EuiFormRow>
    );
  }

  if (error) {
    return (
      <EuiFormRow label={config.title} data-test-subj={`controlGroup-control-${config.id}`}>
        <EuiText size="s" color="danger">
          {error}
        </EuiText>
      </EuiFormRow>
    );
  }

  return (
    <EuiFormRow
      label={config.title}
      data-test-subj={`controlGroup-control-${config.id}`}
    >
      <EuiDualRange
        id={`range-slider-${config.id}`}
        min={minBound}
        max={maxBound}
        step={step as any}
        value={value[0] !== '' ? value : [String(minBound), String(maxBound)]}
        onChange={handleChange}
        showInput
        showRange
        data-test-subj={`rangeSlider-${config.id}`}
        aria-label={config.title}
      />
    </EuiFormRow>
  );
}

import React, { useState, useCallback, useRef } from 'react';
import { EuiFlexGroup, EuiFlexItem } from '@elastic/eui';
import type { ControlConfig, ControlGroupInput } from './types';
import type { Filter } from '../data/types';
import { RangeSlider } from './range_slider';
import { OptionsList } from './options_list';

interface ControlGroupProps {
  input: ControlGroupInput;
  onFiltersChange?: (filters: Filter[]) => void;
}

const WIDTH_TO_GROW: Record<ControlConfig['width'], number> = {
  small: 1,
  medium: 2,
  large: 3,
};

export function ControlGroup({ input, onFiltersChange }: ControlGroupProps) {
  const { controls, chainingSystem } = input;

  // Track each control's filters by control id
  const [controlFilters, setControlFilters] = useState<Record<string, Filter[]>>({});
  // Use a ref to always emit the latest combined filters without stale closures
  const filtersRef = useRef<Record<string, Filter[]>>({});

  const handleControlChange = useCallback(
    (controlId: string, filters: Filter[]) => {
      filtersRef.current = { ...filtersRef.current, [controlId]: filters };
      setControlFilters({ ...filtersRef.current });

      // Flatten all control filters into one array for the callback
      const combined = Object.values(filtersRef.current).flat();
      onFiltersChange?.(combined);
    },
    [onFiltersChange]
  );

  /**
   * In HIERARCHICAL mode, each control receives the combined filters from all
   * preceding controls so that its options/range is scoped by upstream selections.
   */
  const getChainFiltersFor = useCallback(
    (index: number): Filter[] => {
      if (chainingSystem !== 'HIERARCHICAL') return [];
      return controls
        .slice(0, index)
        .flatMap((ctrl) => filtersRef.current[ctrl.id] ?? []);
    },
    [chainingSystem, controls]
  );

  return (
    <EuiFlexGroup
      gutterSize="s"
      wrap
      data-test-subj="controlGroup"
      alignItems="center"
    >
      {controls.map((control, idx) => {
        const growFactor = control.grow ? WIDTH_TO_GROW[control.width] : undefined;
        const chainFilters = getChainFiltersFor(idx);

        return (
          <EuiFlexItem
            key={control.id}
            grow={growFactor as any ?? false}
            style={{ minWidth: 120 }}
            data-test-subj={`controlGroup-controlFrame-${control.id}`}
          >
            {control.type === 'range_slider' ? (
              <RangeSlider
                config={control}
                chainFilters={chainFilters}
                onChange={(filters) => handleControlChange(control.id, filters)}
              />
            ) : (
              <OptionsList
                config={control}
                chainFilters={chainFilters}
                onChange={(filters) => handleControlChange(control.id, filters)}
              />
            )}
          </EuiFlexItem>
        );
      })}
    </EuiFlexGroup>
  );
}

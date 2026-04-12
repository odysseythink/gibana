import type { Filter } from '../data/types';

export type ControlType = 'range_slider' | 'options_list';

export interface ControlConfig {
  id: string;
  type: ControlType;
  title: string;
  fieldName: string;
  dataViewId: string;
  width: 'small' | 'medium' | 'large';
  grow?: boolean;
  options?: ControlOptions;
}

export interface ControlOptions {
  // Range slider
  min?: number;
  max?: number;
  step?: number;
  // Options list
  singleSelect?: boolean;
  sortOrder?: 'asc' | 'desc';
  runPastTimeout?: number;
  exclude?: boolean;
}

export interface ControlGroupInput {
  chainingSystem: 'HIERARCHICAL' | 'NONE';
  controls: ControlConfig[];
  ignoreParentSettings?: {
    ignoreFilters?: boolean;
    ignoreQuery?: boolean;
    ignoreTimerange?: boolean;
  };
}

export interface ControlOutput {
  filters: Filter[];
}

export type { Filter };

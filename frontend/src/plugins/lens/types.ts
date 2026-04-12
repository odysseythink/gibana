import type { AggConfig, Query, Filter, TimeRange, FieldInfo } from '../data/types';

// Visualization type IDs
export type VisualizationType = 'lnsXY' | 'lnsPie' | 'lnsDatatable' | 'lnsMetric' | 'lnsGauge' | 'lnsHeatmap' | 'lnsTagcloud';

// XY sub-types
export type XYChartType = 'bar' | 'bar_horizontal' | 'bar_stacked' | 'bar_percentage_stacked' | 'line' | 'area' | 'area_stacked' | 'area_percentage_stacked';

// Lens saved object attributes
export interface LensAttributes {
  title: string;
  description?: string;
  visualizationType: VisualizationType;
  state: LensState;
  references?: Array<{ type: string; id: string; name: string }>;
}

// Main editor state
export interface LensState {
  datasourceState: DatasourceState;
  visualizationState: VisualizationState;
  query: Query;
  filters: Filter[];
}

// Datasource state (form-based = aggregation-based)
export interface DatasourceState {
  layers: DatasourceLayer[];
  currentDataViewId?: string;
}

export interface DatasourceLayer {
  layerId: string;
  columns: DatasourceColumn[];
  indexPatternId: string;
}

export interface DatasourceColumn {
  columnId: string;
  operationType: OperationType;
  sourceField: string;
  label?: string;
  params?: Record<string, unknown>;
  isBucketed: boolean;
  dataType: string; // 'number' | 'date' | 'string'
}

export type OperationType =
  | 'count' | 'sum' | 'avg' | 'min' | 'max' | 'median' | 'cardinality' | 'percentile'
  | 'date_histogram' | 'terms' | 'filters' | 'range' | 'intervals';

// Visualization state (each viz type defines its own shape)
export type VisualizationState =
  | XYVisualizationState
  | PieVisualizationState
  | DatatableVisualizationState
  | MetricVisualizationState
  | GaugeVisualizationState
  | HeatmapVisualizationState
  | TagcloudVisualizationState;

export interface XYVisualizationState {
  type: 'lnsXY';
  preferredSeriesType: XYChartType;
  layers: XYLayerConfig[];
  legend?: { isVisible: boolean; position: 'top' | 'right' | 'bottom' | 'left' };
  valueLabels?: 'hide' | 'show';
  fittingFunction?: 'None' | 'Zero' | 'Linear' | 'Carry' | 'Lookahead' | 'Average' | 'Nearest';
  axisTitleVisibilitySettings?: { x: boolean; yLeft: boolean; yRight: boolean };
}

export interface XYLayerConfig {
  layerId: string;
  seriesType: XYChartType;
  xAccessor?: string;     // column ID
  yAccessors: string[];   // column IDs
  splitAccessor?: string; // column ID for series split
  palette?: string;
}

export interface PieVisualizationState {
  type: 'lnsPie';
  shape: 'pie' | 'donut';
  layers: Array<{ layerId: string; primaryGroups: string[]; metric?: string; }>;
}

export interface DatatableVisualizationState {
  type: 'lnsDatatable';
  layerId: string;
  columns: Array<{ columnId: string; width?: number; hidden?: boolean; alignment?: 'left' | 'center' | 'right'; }>;
  sortingColumnId?: string;
  sortingDirection?: 'asc' | 'desc';
}

export interface MetricVisualizationState {
  type: 'lnsMetric';
  layerId: string;
  accessor?: string;
  secondaryAccessor?: string;
  maxAccessor?: string;
  subtitle?: string;
  colorMode?: 'None' | 'Labels' | 'Background';
}

export interface GaugeVisualizationState {
  type: 'lnsGauge';
  layerId: string;
  metricAccessor?: string;
  minAccessor?: string;
  maxAccessor?: string;
  goalAccessor?: string;
  shape: 'horizontalBullet' | 'verticalBullet' | 'semiCircle' | 'arc' | 'circle';
}

export interface HeatmapVisualizationState {
  type: 'lnsHeatmap';
  layerId: string;
  xAccessor?: string;
  yAccessor?: string;
  valueAccessor?: string;
  gridConfig?: { isCellLabelVisible: boolean; };
}

export interface TagcloudVisualizationState {
  type: 'lnsTagcloud';
  layerId: string;
  tagAccessor?: string;
  valueAccessor?: string;
  maxFontSize?: number;
  minFontSize?: number;
}

// Visualization interface that each viz type implements
export interface Visualization<T extends VisualizationState = VisualizationState> {
  id: VisualizationType;
  label: string;
  icon: string;
  getInitialState(layerId: string): T;
  getSuggestions(context: SuggestionContext): Suggestion[];
  toExpression(state: T, datasource: DatasourceState): string | null;
}

export interface SuggestionContext {
  columns: DatasourceColumn[];
  layerId: string;
  changeType: 'initial' | 'extended' | 'reduced' | 'unchanged';
}

export interface Suggestion {
  title: string;
  score: number;
  visualizationType: VisualizationType;
  visualizationState: VisualizationState;
  hide?: boolean;
  incomplete?: boolean;
}

// Re-export data types used across lens
export type { AggConfig, Query, Filter, TimeRange, FieldInfo };

// frontend/src/plugins/visualize/types.ts
import { BucketConfig, MetricConfig } from '../shared/agg';

export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'metric' | 'table' | 'map';

export interface GeoConfig {
  // geo_point field name (e.g., "location")
  geoField: string;
  // Max number of docs to plot
  limit?: number;
}

export interface Visualization {
  id?: string;
  title: string;
  description?: string;
  type: ChartType;
  dataViewId: string;
  query?: string;
  bucket?: BucketConfig;
  metric: MetricConfig;
  geo?: GeoConfig;  // Only populated when type === 'map'
}

export type MapLayerType = 'documents' | 'heatmap' | 'clusters';

export interface MapLayer {
  id: string;
  type: MapLayerType;
  label: string;
  dataViewId?: string;
  geoField?: string;
  visible: boolean;
  opacity: number;
  color?: string;
}

export interface MapSettings {
  zoom: number;
  center: [number, number];
  basemap: 'osm' | 'satellite';
}

export interface MapState {
  id?: string;
  title: string;
  description?: string;
  layers: MapLayer[];
  settings: MapSettings;
}

export interface GeoDocument {
  id: string;
  lat: number;
  lon: number;
  label?: string;
  fields: Record<string, unknown>;
}

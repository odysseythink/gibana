import { http } from '../../services/http';
import type { GeoDocument } from './types';

export interface FetchGeoDocsOptions {
  dataViewId: string;
  geoField: string;
  size?: number;
  query?: Record<string, unknown>;
}

export async function fetchGeoDocs(opts: FetchGeoDocsOptions): Promise<GeoDocument[]> {
  const { dataViewId, geoField, size = 500, query } = opts;

  try {
    const body = {
      size,
      _source: true,
      query: query ?? { match_all: {} },
    };

    const response = await http.fetch<any>('/internal/search/es', {
      method: 'POST',
      body: { index: dataViewId, body },
    });

    const docs: GeoDocument[] = [];
    for (const hit of response.hits?.hits ?? []) {
      const src = hit._source;
      const geoValue = src[geoField];

      if (!geoValue) continue;

      let lat: number | undefined;
      let lon: number | undefined;

      if (typeof geoValue === 'object' && geoValue !== null) {
        const g = geoValue as Record<string, unknown>;
        if (typeof g.lat === 'number' && typeof g.lon === 'number') {
          lat = g.lat;
          lon = g.lon;
        }
      } else if (typeof geoValue === 'string') {
        // "lat,lon" format
        const parts = geoValue.split(',');
        if (parts.length === 2) {
          lat = parseFloat(parts[0]);
          lon = parseFloat(parts[1]);
        }
      }

      if (lat !== undefined && lon !== undefined && !isNaN(lat) && !isNaN(lon)) {
        docs.push({ id: hit._id, lat, lon, fields: src });
      }
    }

    return docs;
  } catch {
    return [];
  }
}

export async function fetchDataViews(): Promise<Array<{ id: string; title: string; geoFields: string[] }>> {
  try {
    const response = await http.fetch<any>('/api/data_views');
    const dataViews = response.data_views ?? response.data_view ?? response ?? [];
    return (Array.isArray(dataViews) ? dataViews : []).map((dv: any) => ({
      id: dv.id,
      title: dv.title,
      geoFields: (dv.fields ?? [])
        .filter((f: any) => f.type === 'geo_point' || f.type === 'geo_shape')
        .map((f: any) => f.name),
    }));
  } catch {
    return [];
  }
}

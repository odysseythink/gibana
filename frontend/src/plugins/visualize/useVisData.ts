// frontend/src/plugins/visualize/useVisData.ts
import { useQuery } from '@tanstack/react-query';
import { search, fieldCaps, extractFields } from '../discover/service';
import { buildAggQuery, extractRows, VisQuery } from '../shared/agg';
import { MapPoint } from './charts/MapChart';

export function useVisData(q: VisQuery | null, enabled = true) {
  return useQuery({
    queryKey: ['vis-data', q],
    queryFn: async () => {
      if (!q) return { rows: [] };
      const { index, body } = buildAggQuery(q);
      const resp = await search(index, body);
      return { rows: extractRows(resp, q.metric.type) };
    },
    enabled: enabled && !!q && !!q.index,
  });
}

export function useFieldsForVis(index: string) {
  return useQuery({
    queryKey: ['vis-fields', index],
    queryFn: async () => {
      const caps = await fieldCaps(index);
      return extractFields(caps);
    },
    enabled: !!index,
  });
}

export interface MapQuery {
  index: string;
  geoField: string;        // e.g. "location"
  query?: string;          // query_string (optional)
  searchableFields?: string[];
  limit?: number;
}

export function useMapData(q: MapQuery | null, enabled = true) {
  return useQuery({
    queryKey: ['vis-map-data', q],
    queryFn: async () => {
      if (!q) return { points: [] as MapPoint[] };

      // Build a bool query that enforces the geo field is present, plus optional
      // user query_string. Elastigo's geo_bounding_box is stubbed so we skip
      // bounding-box filtering; the whole visible subset is rendered.
      const must: any[] = [];
      const filter: any[] = [{ exists: { field: q.geoField } }];

      if (q.query && q.query.trim()) {
        must.push({
          query_string: {
            query: q.query,
            fields: q.searchableFields && q.searchableFields.length > 0 ? q.searchableFields : ['message'],
          },
        });
      }

      const body = {
        query: { bool: { must, filter } },
        size: q.limit || 500,
      };

      const resp = await search(q.index, body);

      const points: MapPoint[] = [];
      for (const hit of resp.hits.hits || []) {
        const src = hit._source || {};
        const geo = getNested(src, q.geoField);
        const point = normalizeGeoPoint(geo);
        if (point) {
          points.push({
            id: hit._id,
            lat: point.lat,
            lon: point.lon,
            label: src.name || src.title || hit._id,
            source: src,
          });
        }
      }
      return { points };
    },
    enabled: enabled && !!q && !!q.index && !!q.geoField,
  });
}

function getNested(obj: any, path: string): any {
  return path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
}

// geo_point values can arrive as {lat, lon}, [lon, lat], or "lat,lon" strings.
function normalizeGeoPoint(v: any): { lat: number; lon: number } | null {
  if (!v) return null;
  if (typeof v === 'object' && 'lat' in v && 'lon' in v) {
    return { lat: Number(v.lat), lon: Number(v.lon) };
  }
  if (Array.isArray(v) && v.length >= 2) {
    // GeoJSON order: [lon, lat]
    return { lon: Number(v[0]), lat: Number(v[1]) };
  }
  if (typeof v === 'string') {
    const parts = v.split(',').map(s => Number(s.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return { lat: parts[0], lon: parts[1] };
    }
  }
  return null;
}

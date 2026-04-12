// frontend/src/plugins/visualize/charts/MapChart.tsx
import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { EuiLoadingSpinner, EuiCallOut, EuiText } from '@elastic/eui';

// Leaflet's default marker icons break under bundlers (the images are resolved
// via relative paths). Wire them manually from the npm package.
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  label?: string;
  source?: Record<string, any>;
}

interface MapChartProps {
  points: MapPoint[];
  loading?: boolean;
  error?: string | null;
}

// Auto-fit the map view to the points on first render.
function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) {
      map.setView([20, 0], 2);
      return;
    }
    const bounds = L.latLngBounds(points.map(p => [p.lat, p.lon]));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 10 });
  }, [points, map]);
  return null;
}

export function MapChart({ points, loading, error }: MapChartProps) {
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <EuiLoadingSpinner size="xl" />
      </div>
    );
  }
  if (error) {
    return <EuiCallOut color="danger" title="Map error" iconType="alert"><p>{error}</p></EuiCallOut>;
  }
  if (points.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <EuiText color="subdued" size="s">No geo points found. Make sure the selected field has a geo_point type and documents contain lat/lon values.</EuiText>
      </div>
    );
  }

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <MapContainer
        center={[points[0].lat, points[0].lon]}
        zoom={3}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />
        {points.map(p => (
          <Marker key={p.id} position={[p.lat, p.lon]}>
            <Popup>
              <strong>{p.label || p.id}</strong>
              {p.source && (
                <div style={{ fontSize: 11, fontFamily: 'monospace', marginTop: 4 }}>
                  {Object.entries(p.source)
                    .filter(([k]) => k !== 'location')
                    .slice(0, 6)
                    .map(([k, v]) => (
                      <div key={k}>
                        <strong>{k}:</strong>{' '}
                        {typeof v === 'object' ? JSON.stringify(v).slice(0, 60) : String(v).slice(0, 60)}
                      </div>
                    ))}
                </div>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

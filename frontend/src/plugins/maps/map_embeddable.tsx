import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { EuiLoadingSpinner, EuiText } from '@elastic/eui';
import type { MapState, GeoDocument } from './types';
import { fetchGeoDocs } from './service';

import 'leaflet/dist/leaflet.css';

interface MapEmbeddableProps {
  state: MapState;
}

export function MapEmbeddable({ state }: MapEmbeddableProps) {
  const [docs, setDocs] = useState<GeoDocument[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const docLayers = state.layers.filter(
      (l) => l.visible && l.dataViewId && l.geoField
    );
    if (docLayers.length === 0) return;

    setLoading(true);
    Promise.all(
      docLayers.map((layer) =>
        fetchGeoDocs({ dataViewId: layer.dataViewId!, geoField: layer.geoField! })
      )
    )
      .then((results) => setDocs(results.flat()))
      .finally(() => setLoading(false));
  }, [state.layers]);

  const { zoom, center } = state.settings;

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      {loading && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1000,
            background: 'white',
            borderRadius: 4,
            padding: '4px 8px',
          }}
        >
          <EuiLoadingSpinner size="m" />
        </div>
      )}
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {docs.map((doc) => (
          <CircleMarker
            key={doc.id}
            center={[doc.lat, doc.lon]}
            radius={6}
            pathOptions={{ color: '#0077CC', fillColor: '#0077CC', fillOpacity: 0.7 }}
          >
            <Popup>
              <EuiText size="xs">
                <p>{doc.label ?? doc.id}</p>
              </EuiText>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

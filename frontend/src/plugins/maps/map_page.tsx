import React, { useEffect, useState, useCallback } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import {
  EuiPage,
  EuiPageBody,
  EuiPageHeader,
  EuiPageHeaderSection,
  EuiTitle,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSelect,
  EuiFieldText,
  EuiLoadingSpinner,
  EuiText,
  EuiSpacer,
  EuiPanel,
} from '@elastic/eui';
import type { MapLayer, MapSettings, GeoDocument } from './types';
import { LayerPanel } from './layer_panel';
import { fetchGeoDocs, fetchDataViews } from './service';

import 'leaflet/dist/leaflet.css';

function MapUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  return null;
}

function generateId() {
  return Math.random().toString(36).slice(2);
}

export default function MapPage() {
  const [layers, setLayers] = useState<MapLayer[]>([]);
  const [settings, setSettings] = useState<MapSettings>({
    zoom: 4,
    center: [37.09, -95.71],
    basemap: 'osm',
  });
  const [docs, setDocs] = useState<GeoDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [dataViews, setDataViews] = useState<Array<{ id: string; title: string; geoFields: string[] }>>([]);
  const [title, setTitle] = useState('New Map');

  useEffect(() => {
    fetchDataViews().then(setDataViews);
  }, []);

  const loadDocs = useCallback(async (currentLayers: MapLayer[]) => {
    const activeLayers = currentLayers.filter((l) => l.visible && l.dataViewId && l.geoField);
    if (activeLayers.length === 0) {
      setDocs([]);
      return;
    }
    setLoading(true);
    try {
      const results = await Promise.all(
        activeLayers.map((layer) =>
          fetchGeoDocs({ dataViewId: layer.dataViewId!, geoField: layer.geoField! })
        )
      );
      setDocs(results.flat());
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLayersChange = (newLayers: MapLayer[]) => {
    setLayers(newLayers);
    loadDocs(newLayers);
  };

  return (
    <EuiPage paddingSize="none" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <EuiPageHeader
        style={{ padding: '12px 16px', borderBottom: '1px solid #D3DAE6', flexShrink: 0 }}
      >
        <EuiPageHeaderSection>
          <EuiFlexGroup alignItems="center" gutterSize="m">
            <EuiFlexItem grow={false}>
              <EuiTitle size="s">
                <h1>Maps</h1>
              </EuiTitle>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiFieldText
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Map title"
                compressed
              />
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiPageHeaderSection>
        <EuiPageHeaderSection>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiButton
                iconType="layers"
                onClick={() => setShowLayerPanel(true)}
                size="s"
              >
                Layers
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton fill size="s" iconType="save">
                Save
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiPageHeaderSection>
      </EuiPageHeader>

      <EuiPageBody style={{ flex: 1, position: 'relative' }}>
        {loading && (
          <div
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              zIndex: 1000,
              background: 'white',
              borderRadius: 4,
              padding: '8px 12px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <EuiLoadingSpinner size="m" />
            <EuiText size="xs">Loading data...</EuiText>
          </div>
        )}

        {layers.length === 0 && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1000,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <EuiPanel paddingSize="l" hasBorder style={{ pointerEvents: 'auto' }}>
              <EuiText>
                <h3>No layers added</h3>
                <p>Click the Layers button to add a geo data layer to your map.</p>
              </EuiText>
              <EuiSpacer size="m" />
              <EuiButton onClick={() => setShowLayerPanel(true)} fill>
                Add Layer
              </EuiButton>
            </EuiPanel>
          </div>
        )}

        <MapContainer
          center={settings.center}
          zoom={settings.zoom}
          style={{ height: '100%', width: '100%' }}
        >
          <MapUpdater center={settings.center} zoom={settings.zoom} />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          {docs.map((doc) => (
            <CircleMarker
              key={doc.id}
              center={[doc.lat, doc.lon]}
              radius={6}
              pathOptions={{ color: '#006BB4', fillColor: '#0077CC', fillOpacity: 0.75 }}
            >
              <Popup>
                <EuiText size="xs">
                  <strong>{doc.id}</strong>
                  <br />
                  {doc.lat.toFixed(4)}, {doc.lon.toFixed(4)}
                </EuiText>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </EuiPageBody>

      {showLayerPanel && (
        <LayerPanel
          layers={layers}
          dataViews={dataViews}
          onClose={() => setShowLayerPanel(false)}
          onLayersChange={handleLayersChange}
        />
      )}
    </EuiPage>
  );
}

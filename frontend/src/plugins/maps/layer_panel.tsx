import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiSelect,
  EuiFieldText,
  EuiColorPicker,
  EuiRange,
  EuiSpacer,
  EuiPanel,
  EuiText,
  EuiButtonIcon,
  EuiSwitch,
} from '@elastic/eui';
import type { MapLayer, MapLayerType } from './types';

interface DataViewOption {
  id: string;
  title: string;
  geoFields: string[];
}

interface LayerPanelProps {
  layers: MapLayer[];
  dataViews: DataViewOption[];
  onClose: () => void;
  onLayersChange: (layers: MapLayer[]) => void;
}

function generateId() {
  return Math.random().toString(36).slice(2);
}

export function LayerPanel({ layers, dataViews, onClose, onLayersChange }: LayerPanelProps) {
  const [editingLayer, setEditingLayer] = useState<MapLayer | null>(null);

  const layerTypeOptions = [
    { value: 'documents' as MapLayerType, text: 'Documents' },
    { value: 'heatmap' as MapLayerType, text: 'Heatmap' },
    { value: 'clusters' as MapLayerType, text: 'Clusters' },
  ];

  const dataViewOptions = [
    { value: '', text: 'Select data view...' },
    ...dataViews.map((dv) => ({ value: dv.id, text: dv.title })),
  ];

  const geoFieldOptions = (dataViewId: string) => {
    const dv = dataViews.find((d) => d.id === dataViewId);
    if (!dv) return [{ value: '', text: 'Select geo field...' }];
    return [
      { value: '', text: 'Select geo field...' },
      ...dv.geoFields.map((f) => ({ value: f, text: f })),
    ];
  };

  const handleAddLayer = () => {
    const newLayer: MapLayer = {
      id: generateId(),
      type: 'documents',
      label: 'New Layer',
      visible: true,
      opacity: 0.8,
      color: '#54B399',
    };
    setEditingLayer(newLayer);
  };

  const handleSaveLayer = () => {
    if (!editingLayer) return;
    const exists = layers.find((l) => l.id === editingLayer.id);
    if (exists) {
      onLayersChange(layers.map((l) => (l.id === editingLayer.id ? editingLayer : l)));
    } else {
      onLayersChange([...layers, editingLayer]);
    }
    setEditingLayer(null);
  };

  const handleDeleteLayer = (id: string) => {
    onLayersChange(layers.filter((l) => l.id !== id));
  };

  const handleToggleLayer = (id: string) => {
    onLayersChange(layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
  };

  return (
    <EuiFlyout onClose={onClose} size="s" aria-labelledby="layer-panel-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="layer-panel-title">Map Layers</h2>
        </EuiTitle>
      </EuiFlyoutHeader>

      <EuiFlyoutBody>
        {editingLayer ? (
          <>
            <EuiFormRow label="Layer Name">
              <EuiFieldText
                value={editingLayer.label}
                onChange={(e) => setEditingLayer({ ...editingLayer, label: e.target.value })}
              />
            </EuiFormRow>

            <EuiFormRow label="Layer Type">
              <EuiSelect
                options={layerTypeOptions}
                value={editingLayer.type}
                onChange={(e) =>
                  setEditingLayer({ ...editingLayer, type: e.target.value as MapLayerType })
                }
              />
            </EuiFormRow>

            <EuiFormRow label="Data View">
              <EuiSelect
                options={dataViewOptions}
                value={editingLayer.dataViewId ?? ''}
                onChange={(e) => setEditingLayer({ ...editingLayer, dataViewId: e.target.value })}
              />
            </EuiFormRow>

            {editingLayer.dataViewId && (
              <EuiFormRow label="Geo Field">
                <EuiSelect
                  options={geoFieldOptions(editingLayer.dataViewId)}
                  value={editingLayer.geoField ?? ''}
                  onChange={(e) => setEditingLayer({ ...editingLayer, geoField: e.target.value })}
                />
              </EuiFormRow>
            )}

            <EuiFormRow label="Color">
              <EuiColorPicker
                color={editingLayer.color ?? '#54B399'}
                onChange={(color) => setEditingLayer({ ...editingLayer, color })}
              />
            </EuiFormRow>

            <EuiFormRow label={`Opacity: ${Math.round((editingLayer.opacity ?? 0.8) * 100)}%`}>
              <EuiRange
                min={0}
                max={100}
                value={Math.round((editingLayer.opacity ?? 0.8) * 100)}
                onChange={(e) =>
                  setEditingLayer({
                    ...editingLayer,
                    opacity: parseInt((e.target as HTMLInputElement).value) / 100,
                  })
                }
              />
            </EuiFormRow>

            <EuiSpacer />
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiButton fill onClick={handleSaveLayer}>
                  Save Layer
                </EuiButton>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty onClick={() => setEditingLayer(null)}>Cancel</EuiButtonEmpty>
              </EuiFlexItem>
            </EuiFlexGroup>
          </>
        ) : (
          <>
            <EuiButton iconType="plus" onClick={handleAddLayer} fullWidth>
              Add Layer
            </EuiButton>
            <EuiSpacer size="m" />
            {layers.length === 0 && (
              <EuiText color="subdued" textAlign="center">
                <p>No layers added yet.</p>
              </EuiText>
            )}
            {layers.map((layer) => (
              <EuiPanel key={layer.id} paddingSize="s" style={{ marginBottom: 8 }}>
                <EuiFlexGroup alignItems="center" gutterSize="s">
                  <EuiFlexItem>
                    <EuiText size="s">
                      <strong>{layer.label}</strong>
                      <br />
                      <span style={{ color: '#69707D' }}>{layer.type}</span>
                    </EuiText>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiSwitch
                      label=""
                      checked={layer.visible}
                      onChange={() => handleToggleLayer(layer.id)}
                      compressed
                    />
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiButtonIcon
                      iconType="pencil"
                      aria-label="Edit layer"
                      onClick={() => setEditingLayer(layer)}
                    />
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiButtonIcon
                      iconType="trash"
                      color="danger"
                      aria-label="Delete layer"
                      onClick={() => handleDeleteLayer(layer.id)}
                    />
                  </EuiFlexItem>
                </EuiFlexGroup>
              </EuiPanel>
            ))}
          </>
        )}
      </EuiFlyoutBody>

      <EuiFlyoutFooter>
        <EuiButtonEmpty onClick={onClose}>Close</EuiButtonEmpty>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}

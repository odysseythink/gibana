import React, { useReducer, useEffect, useState, useCallback } from 'react';
import {
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiLoadingSpinner,
  EuiCallOut,
} from '@elastic/eui';
import { lensReducer, createInitialState } from '../state/lens_state';
import { DataPanel } from './data_panel';
import { WorkspacePanel } from './workspace_panel';
import { ConfigPanel } from './config_panel';
import { Toolbar } from './toolbar';
import { SuggestionPanel } from './suggestion_panel';
import { SaveModal } from './save_modal';
import { visualizationTypes } from '../visualizations';
import { addColumn, createLayer, generateId } from '../datasource/form_based';
import { http } from '../../../services/http';
import type {
  LensAttributes,
  LensState,
  VisualizationType,
  VisualizationState,
  FieldInfo,
} from '../types';

interface EditorFrameProps {
  initialState?: LensState;
  savedObjectId?: string;
  onSave?: (attrs: LensAttributes) => void;
}

export function EditorFrame({ initialState, savedObjectId, onSave }: EditorFrameProps) {
  const [state, dispatch] = useReducer(lensReducer, initialState ?? createInitialState());
  const [title, setTitle] = useState('');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();
  const [isLoadingState, setIsLoadingState] = useState(Boolean(savedObjectId));
  const [loadError, setLoadError] = useState<string | undefined>();

  // Load saved object if savedObjectId is provided
  useEffect(() => {
    if (!savedObjectId) return;
    let cancelled = false;

    setIsLoadingState(true);
    setLoadError(undefined);

    http
      .fetch<{ _source: { attributes: LensAttributes } }>(
        `/api/saved_objects/lens/${savedObjectId}`
      )
      .then((resp) => {
        if (cancelled) return;
        const attrs = resp._source?.attributes;
        if (attrs) {
          setTitle(attrs.title ?? '');
          dispatch({ type: 'LOAD_STATE', state: attrs.state });
        }
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setLoadError(err.message ?? 'Failed to load visualization');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingState(false);
      });

    return () => {
      cancelled = true;
    };
  }, [savedObjectId]);

  const activeVizType = state.visualizationState.type;

  const handleVizTypeChange = useCallback(
    (vizType: VisualizationType) => {
      const viz = visualizationTypes.find((v) => v.id === vizType);
      if (!viz) return;
      const layerId =
        state.datasourceState.layers[0]?.layerId ?? generateId();
      const newVizState = viz.getInitialState(layerId);
      dispatch({ type: 'SET_VISUALIZATION_TYPE', vizType, state: newVizState });
    },
    [state.datasourceState.layers]
  );

  const handleVisualizationChange = useCallback((vizState: VisualizationState) => {
    dispatch({ type: 'UPDATE_VISUALIZATION', state: vizState });
  }, []);

  const handleFieldClick = useCallback(
    (field: FieldInfo) => {
      const layers = state.datasourceState.layers;
      const indexPatternId = state.datasourceState.currentDataViewId ?? '';

      let layer =
        layers[0] ?? createLayer(indexPatternId);

      // Infer a sensible operation type from field type
      let opType: import('../types').OperationType = 'terms';
      if (field.type === 'date') {
        opType = 'date_histogram';
      } else if (field.type === 'number') {
        opType = 'avg';
      }

      const updatedLayer = addColumn(layer, opType, field.name, field.name);

      const updatedLayers = layers.length > 0 ? [updatedLayer, ...layers.slice(1)] : [updatedLayer];

      dispatch({
        type: 'UPDATE_DATASOURCE',
        state: { ...state.datasourceState, layers: updatedLayers },
      });
    },
    [state.datasourceState]
  );

  const handleAddLayer = useCallback(() => {
    const indexPatternId = state.datasourceState.currentDataViewId ?? '';
    const newLayer = createLayer(indexPatternId);
    dispatch({
      type: 'UPDATE_DATASOURCE',
      state: {
        ...state.datasourceState,
        layers: [...state.datasourceState.layers, newLayer],
      },
    });
  }, [state.datasourceState]);

  const handleApplySuggestion = useCallback(
    (suggestion: import('../types').Suggestion) => {
      dispatch({
        type: 'SET_VISUALIZATION_TYPE',
        vizType: suggestion.visualizationType,
        state: suggestion.visualizationState,
      });
    },
    []
  );

  const handleSave = useCallback(
    async (attrs: Pick<LensAttributes, 'title' | 'description'>) => {
      if (!onSave) {
        setIsSaveModalOpen(false);
        return;
      }
      setIsSaving(true);
      setSaveError(undefined);
      try {
        const fullAttrs: LensAttributes = {
          title: attrs.title,
          description: attrs.description,
          visualizationType: activeVizType,
          state,
        };
        await onSave(fullAttrs);
        setTitle(attrs.title);
        setIsSaveModalOpen(false);
      } catch (err: unknown) {
        setSaveError((err as Error)?.message ?? 'Save failed');
      } finally {
        setIsSaving(false);
      }
    },
    [onSave, state, activeVizType]
  );

  const currentIndexPatternId =
    state.datasourceState.layers[0]?.indexPatternId ??
    state.datasourceState.currentDataViewId ??
    '';

  if (isLoadingState) {
    return (
      <EuiFlexGroup
        justifyContent="center"
        alignItems="center"
        style={{ height: '100%' }}
      >
        <EuiFlexItem grow={false}>
          <EuiLoadingSpinner size="xl" />
        </EuiFlexItem>
      </EuiFlexGroup>
    );
  }

  if (loadError) {
    return (
      <EuiCallOut title="Failed to load visualization" color="danger" iconType="alert">
        <p>{loadError}</p>
      </EuiCallOut>
    );
  }

  return (
    <EuiFlexGroup
      direction="column"
      gutterSize="none"
      style={{ height: '100%' }}
      responsive={false}
    >
      {/* Top toolbar row */}
      <EuiFlexItem grow={false}>
        <EuiPanel paddingSize="s" hasBorder={false} hasShadow={false} borderRadius="none">
          {saveError && (
            <EuiCallOut title="Save error" color="danger" iconType="alert" size="s">
              <p>{saveError}</p>
            </EuiCallOut>
          )}
          <Toolbar
            title={title}
            activeVizType={activeVizType}
            onTitleChange={setTitle}
            onVizTypeChange={handleVizTypeChange}
            onSave={() => setIsSaveModalOpen(true)}
          />
        </EuiPanel>
      </EuiFlexItem>

      {/* Middle row: data panel | workspace | config panel */}
      <EuiFlexItem style={{ minHeight: 0 }}>
        <EuiFlexGroup gutterSize="none" style={{ height: '100%' }} responsive={false}>
          {/* Left: Data panel (250px) */}
          <EuiFlexItem grow={false} style={{ width: 250, borderRight: '1px solid #d3dae6' }}>
            <DataPanel
              indexPatternId={currentIndexPatternId}
              onFieldClick={handleFieldClick}
            />
          </EuiFlexItem>

          {/* Center: Workspace */}
          <EuiFlexItem style={{ minWidth: 0 }}>
            <WorkspacePanel state={state} />
          </EuiFlexItem>

          {/* Right: Config panel (300px) */}
          <EuiFlexItem grow={false} style={{ width: 300, borderLeft: '1px solid #d3dae6' }}>
            <ConfigPanel
              state={state}
              onVisualizationChange={handleVisualizationChange}
              onAddLayer={handleAddLayer}
            />
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlexItem>

      {/* Bottom: Suggestion panel */}
      <EuiFlexItem grow={false} style={{ borderTop: '1px solid #d3dae6' }}>
        <SuggestionPanel
          state={state}
          onApplySuggestion={handleApplySuggestion}
        />
      </EuiFlexItem>

      {/* Save modal */}
      {isSaveModalOpen && (
        <SaveModal
          initialTitle={title}
          onSave={handleSave}
          onClose={() => setIsSaveModalOpen(false)}
          isSaving={isSaving}
        />
      )}
    </EuiFlexGroup>
  );
}

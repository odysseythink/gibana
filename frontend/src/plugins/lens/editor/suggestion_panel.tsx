import React, { useMemo } from 'react';
import {
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiText,
  EuiIcon,
  EuiTitle,
} from '@elastic/eui';
import type { LensState, Suggestion, SuggestionContext } from '../types';
import { visualizationTypes } from '../visualizations';

interface SuggestionPanelProps {
  state: LensState;
  onApplySuggestion: (suggestion: Suggestion) => void;
}

export function SuggestionPanel({ state, onApplySuggestion }: SuggestionPanelProps) {
  const suggestions = useMemo(() => {
    const { datasourceState } = state;
    const layer = datasourceState.layers[0];
    if (!layer || layer.columns.length === 0) return [];

    const context: SuggestionContext = {
      columns: layer.columns,
      layerId: layer.layerId,
      changeType: 'initial',
    };

    const allSuggestions: Suggestion[] = [];
    for (const viz of visualizationTypes) {
      const vizSuggestions = viz.getSuggestions(context);
      allSuggestions.push(...vizSuggestions);
    }

    return allSuggestions
      .filter((s) => !s.hide)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [state]);

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <EuiPanel
      paddingSize="s"
      style={{ borderTop: '1px solid #d3dae6' }}
      hasBorder={false}
      hasShadow={false}
    >
      <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            <strong>Suggestions</strong>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFlexGroup gutterSize="s" responsive={false} style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
            {suggestions.map((suggestion, index) => (
              <EuiFlexItem key={index} grow={false}>
                <SuggestionCard
                  suggestion={suggestion}
                  isActive={
                    state.visualizationState.type === suggestion.visualizationType &&
                    JSON.stringify(state.visualizationState) ===
                      JSON.stringify(suggestion.visualizationState)
                  }
                  onClick={() => onApplySuggestion(suggestion)}
                />
              </EuiFlexItem>
            ))}
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPanel>
  );
}

interface SuggestionCardProps {
  suggestion: Suggestion;
  isActive: boolean;
  onClick: () => void;
}

function SuggestionCard({ suggestion, isActive, onClick }: SuggestionCardProps) {
  const viz = visualizationTypes.find((v) => v.id === suggestion.visualizationType);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '6px 10px',
        border: `1px solid ${isActive ? '#006bb8' : '#d3dae6'}`,
        borderRadius: 4,
        cursor: 'pointer',
        minWidth: 80,
        maxWidth: 100,
        backgroundColor: isActive ? '#e6f1f9' : 'transparent',
        transition: 'background-color 0.15s',
      }}
      aria-pressed={isActive}
      aria-label={`Apply suggestion: ${suggestion.title}`}
    >
      {viz && <EuiIcon type={viz.icon} size="m" color={isActive ? 'primary' : 'subdued'} />}
      <EuiText
        size="xs"
        style={{
          marginTop: 4,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: 88,
          color: isActive ? '#006bb8' : undefined,
        }}
      >
        {suggestion.title}
      </EuiText>
      <EuiText size="xs" color="subdued" style={{ fontSize: 10 }}>
        {Math.round(suggestion.score * 100)}%
      </EuiText>
    </div>
  );
}

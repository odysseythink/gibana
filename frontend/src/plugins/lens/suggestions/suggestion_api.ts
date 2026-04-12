import type { Suggestion, SuggestionContext, Visualization, DatasourceColumn } from '../types';

export interface SuggestionsApiInput {
  columns: DatasourceColumn[];
  layerId: string;
  changeType?: 'initial' | 'extended' | 'reduced' | 'unchanged';
  preferredChartType?: string;
}

export function getSuggestions(
  visualizations: Visualization[],
  input: SuggestionsApiInput
): Suggestion[] {
  const context: SuggestionContext = {
    columns: input.columns,
    layerId: input.layerId,
    changeType: input.changeType ?? 'initial',
  };

  const all: Suggestion[] = [];
  for (const viz of visualizations) {
    const suggestions = viz.getSuggestions(context);
    all.push(...suggestions);
  }

  // Sort by score descending
  all.sort((a, b) => b.score - a.score);

  // If preferred chart type, boost matching suggestions
  if (input.preferredChartType) {
    // Move matching types to top while preserving relative order
    const preferred = all.filter(s => s.visualizationType === input.preferredChartType);
    const rest = all.filter(s => s.visualizationType !== input.preferredChartType);
    all.splice(0, all.length, ...preferred, ...rest);
  }

  // Filter out hidden suggestions
  return all.filter(s => !s.hide);
}

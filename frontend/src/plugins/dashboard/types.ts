// frontend/src/plugins/dashboard/types.ts
export type PanelType = 'markdown' | 'saved_search' | 'visualization';

export interface PanelLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Panel {
  id: string;              // unique within dashboard
  type: PanelType;
  title: string;
  layout: PanelLayout;
  config: PanelConfig;
}

export type PanelConfig =
  | { type: 'markdown'; text: string }
  | { type: 'saved_search'; savedSearchId: string }
  | { type: 'visualization'; visualizationId: string };

export interface Dashboard {
  id?: string;
  title: string;
  description?: string;
  panels: Panel[];
  timeRange?: { from: string; to: string };
  query?: string;
}

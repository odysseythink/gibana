export interface ChartExpressionConfig {
  type: string; // 'lens_xy', 'lens_pie', 'lens_metric', etc.
  config: Record<string, unknown>;
}

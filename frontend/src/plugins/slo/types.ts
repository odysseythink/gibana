export type IndicatorType = 'sli_custom' | 'sli_apm';
export type BudgetingMethod = 'occurrences' | 'timeslices';
export type TimeWindowUnit = 'd' | 'w' | 'M';

export interface SLOTimeWindow {
  duration: number;
  unit: TimeWindowUnit;
}

export interface SLO {
  id: string;
  name: string;
  description?: string;
  indicatorType: IndicatorType;
  target: number; // 0..1 (e.g. 0.999 = 99.9%)
  timeWindow: SLOTimeWindow;
  budgetingMethod: BudgetingMethod;
  // Computed status fields (read-only)
  sliValue?: number;   // current SLI value 0..1
  burnRate?: number;   // current burn rate (>1 = burning faster than budget)
  status?: 'healthy' | 'degrading' | 'violated' | 'no_data';
}

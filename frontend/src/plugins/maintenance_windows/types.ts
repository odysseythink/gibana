// frontend/src/plugins/maintenance_windows/types.ts

export type ScheduleType = 'once' | 'recurring';

export interface MaintenanceWindow {
  id: string;
  title: string;
  enabled: boolean;
  scheduleType: ScheduleType;
  // ISO date string for once-off windows
  startDate?: string;
  endDate?: string;
  // Cron expression for recurring windows
  cronExpression?: string;
  // Duration in minutes
  durationMinutes: number;
  // Optional scope: which rule categories are suppressed
  scope?: string[];
  createdAt?: string;
  updatedAt?: string;
}

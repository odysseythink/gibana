export interface RollupDateHistogram {
  field: string;
  interval?: string;
  calendar_interval?: string;
  time_zone?: string;
}

export interface RollupGroups {
  date_histogram: RollupDateHistogram;
  histogram?: {
    fields: string[];
    interval: number;
  };
  terms?: {
    fields: string[];
  };
}

export interface RollupMetric {
  field: string;
  metrics: string[];
}

export interface RollupJobConfig {
  id?: string;
  index_pattern: string;
  rollup_index: string;
  cron: string;
  page_size?: number;
  groups: RollupGroups;
  metrics?: RollupMetric[];
}

export interface RollupJob {
  id: string;
  config?: RollupJobConfig;
  status?: {
    job_state?: string;
    [key: string]: unknown;
  };
  stats?: Record<string, unknown>;
}

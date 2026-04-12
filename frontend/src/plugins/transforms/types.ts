export interface TransformSource {
  index: string | string[];
  query?: Record<string, unknown>;
}

export interface TransformDest {
  index: string;
  pipeline?: string;
}

export interface TransformPivot {
  group_by?: Record<string, unknown>;
  aggregations?: Record<string, unknown>;
}

export interface Transform {
  id: string;
  source?: TransformSource;
  dest?: TransformDest;
  pivot?: TransformPivot;
  frequency?: string;
  description?: string;
  state?: string;
  config?: Record<string, unknown>;
  stats?: Record<string, unknown>;
}

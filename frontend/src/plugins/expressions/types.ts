export interface Datatable {
  type: 'datatable';
  columns: DatatableColumn[];
  rows: DatatableRow[];
  meta?: DatatableMeta;
}

export interface DatatableColumn {
  id: string;
  name: string;
  meta: ColumnMeta;
}

export interface ColumnMeta {
  type: string;
  field?: string;
  index?: string;
  esType?: string;
  params?: Record<string, unknown>;
}

export type DatatableRow = Record<string, unknown>;

export interface DatatableMeta {
  type?: string;
  source?: string;
}

export interface ExpressionValueRender<T = unknown> {
  type: 'render';
  as: string;
  value: T;
}

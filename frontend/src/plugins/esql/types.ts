export interface AggregateQuery { esql: string; }

export interface ESQLEditorProps {
  query: AggregateQuery;
  onQueryChange: (query: AggregateQuery) => void;
  onQuerySubmit: (query: AggregateQuery) => void;
  errors?: Array<{ message: string; startLineNumber?: number; startColumn?: number }>;
  isLoading?: boolean;
  warning?: string;
}

export interface ESQLVariable { name: string; type: string; value: unknown; }

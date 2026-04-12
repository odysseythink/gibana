import React, { useState, useMemo } from 'react';
import {
  EuiDataGrid,
  EuiDataGridColumn,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiText,
} from '@elastic/eui';
import { SearchHit } from './service';

interface DocTableProps {
  hits: SearchHit[];
  columns: string[];
  loading: boolean;
  error: string | null;
  total: number;
}

export function DocTable({ hits, columns, loading, error, total }: DocTableProps) {
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]);

  const gridColumns: EuiDataGridColumn[] = useMemo(() => {
    if (columns.includes('_source') || columns.length === 0) {
      return [
        { id: '_source', displayAsText: 'Document', isSortable: false },
      ];
    }
    return columns.map(c => ({ id: c, displayAsText: c }));
  }, [columns]);

  const actualVisibleColumns = visibleColumns.length > 0
    ? visibleColumns
    : gridColumns.map(c => c.id);

  const renderCellValue = ({ rowIndex, columnId }: { rowIndex: number; columnId: string }) => {
    const hit = hits[rowIndex];
    if (!hit) return '';
    if (columnId === '_source') {
      return (
        <EuiText size="xs" style={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
          {Object.entries(hit._source)
            .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
            .join(' | ')}
        </EuiText>
      );
    }
    const value = getNested(hit._source, columnId);
    return <span>{formatValue(value)}</span>;
  };

  if (error) {
    return (
      <EuiCallOut title="Search failed" color="danger" iconType="alert">
        <p>{error}</p>
      </EuiCallOut>
    );
  }

  if (loading) {
    return <EuiLoadingSpinner size="xl" />;
  }

  if (hits.length === 0) {
    return (
      <EuiEmptyPrompt
        iconType="search"
        title={<h3>No results found</h3>}
        body={<p>Try adjusting your query or time range.</p>}
      />
    );
  }

  return (
    <div>
      <EuiText size="xs" color="subdued">
        Showing {hits.length} of {total.toLocaleString()} hits
      </EuiText>
      <EuiDataGrid
        aria-label="Discover results"
        columns={gridColumns}
        columnVisibility={{ visibleColumns: actualVisibleColumns, setVisibleColumns }}
        rowCount={hits.length}
        renderCellValue={renderCellValue}
        gridStyle={{ border: 'horizontal', stripes: true, rowHover: 'highlight' }}
        toolbarVisibility={{
          showColumnSelector: true,
          showDisplaySelector: false,
          showSortSelector: false,
          showFullScreenSelector: true,
        }}
      />
    </div>
  );
}

function getNested(obj: any, path: string): any {
  return path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
}

function formatValue(v: any): string {
  if (v === undefined || v === null) return '-';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

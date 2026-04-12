import React from 'react';
import ReactDOM from 'react-dom/client';
import { EuiBasicTable } from '@elastic/eui';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface DatatableConfig {
  data: Datatable;
}

function DatatableDisplay({ config }: { config: DatatableConfig }) {
  const { data } = config;

  const columns = data.columns.map((col) => ({
    field: col.id,
    name: col.name,
    truncateText: true,
    sortable: true,
  }));

  return React.createElement(EuiBasicTable as any, {
    columns,
    items: data.rows as Record<string, unknown>[],
    rowHeader: data.columns[0]?.id,
  });
}

export const datatableRenderer: ExpressionRendererDef = {
  name: 'lens_datatable',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(DatatableDisplay, { config: config as DatatableConfig }));
    handlers.done();
  },
};

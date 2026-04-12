import { describe, it, expect } from 'vitest';
import { columnsToAggConfigs, createLayer, addColumn, removeColumn } from './form_based';
import type { DatasourceColumn } from '../types';

describe('columnsToAggConfigs', () => {
  it('converts date_histogram + count columns', () => {
    const columns: DatasourceColumn[] = [
      {
        columnId: 'col-1',
        operationType: 'date_histogram',
        sourceField: '@timestamp',
        label: 'Date',
        isBucketed: true,
        dataType: 'date',
        params: { interval: 'auto' },
      },
      {
        columnId: 'col-2',
        operationType: 'count',
        sourceField: '',
        label: 'Count',
        isBucketed: false,
        dataType: 'number',
      },
    ];

    const aggs = columnsToAggConfigs(columns);

    expect(aggs).toHaveLength(2);

    // date_histogram bucket agg
    expect(aggs[0]).toMatchObject({
      id: 'col-1',
      type: 'date_histogram',
      enabled: true,
      schema: 'bucket',
      params: { field: '@timestamp', interval: 'auto' },
      label: 'Date',
    });

    // count metric agg — no field injected
    expect(aggs[1]).toMatchObject({
      id: 'col-2',
      type: 'count',
      enabled: true,
      schema: 'metric',
      label: 'Count',
    });
    expect(aggs[1].params).not.toHaveProperty('field');
  });

  it('converts terms + avg columns', () => {
    const columns: DatasourceColumn[] = [
      {
        columnId: 'col-3',
        operationType: 'terms',
        sourceField: 'status',
        label: 'Status',
        isBucketed: true,
        dataType: 'string',
        params: { size: 10 },
      },
      {
        columnId: 'col-4',
        operationType: 'avg',
        sourceField: 'bytes',
        label: 'Average bytes',
        isBucketed: false,
        dataType: 'number',
      },
    ];

    const aggs = columnsToAggConfigs(columns);

    expect(aggs).toHaveLength(2);

    expect(aggs[0]).toMatchObject({
      id: 'col-3',
      type: 'terms',
      schema: 'bucket',
      params: { field: 'status', size: 10 },
    });

    expect(aggs[1]).toMatchObject({
      id: 'col-4',
      type: 'avg',
      schema: 'metric',
      params: { field: 'bytes' },
    });
  });
});

describe('addColumn', () => {
  it('adds a column to the layer', () => {
    const layer = createLayer('my-index-pattern');
    expect(layer.columns).toHaveLength(0);

    const updated = addColumn(layer, 'date_histogram', '@timestamp', 'Date');
    expect(updated.columns).toHaveLength(1);

    const col = updated.columns[0];
    expect(col.operationType).toBe('date_histogram');
    expect(col.sourceField).toBe('@timestamp');
    expect(col.label).toBe('Date');
    expect(col.isBucketed).toBe(true);
    expect(col.dataType).toBe('date');
    expect(col.columnId).toBeTruthy();
  });
});

describe('removeColumn', () => {
  it('removes a column from the layer', () => {
    let layer = createLayer('my-index-pattern');
    layer = addColumn(layer, 'terms', 'host.keyword', 'Host');
    layer = addColumn(layer, 'sum', 'bytes', 'Total bytes');

    expect(layer.columns).toHaveLength(2);
    const idToRemove = layer.columns[0].columnId;

    const updated = removeColumn(layer, idToRemove);
    expect(updated.columns).toHaveLength(1);
    expect(updated.columns.find((c) => c.columnId === idToRemove)).toBeUndefined();
  });
});

import type { DatasourceLayer, DatasourceColumn, OperationType } from '../types';
import type { AggConfig } from '../../data/types';

// Maps Lens OperationType to the ES agg type string used in AggConfig
function operationTypeToAggType(op: OperationType): AggConfig['type'] {
  switch (op) {
    case 'count':         return 'count';
    case 'sum':           return 'sum';
    case 'avg':           return 'avg';
    case 'min':           return 'min';
    case 'max':           return 'max';
    case 'median':        return 'median';
    case 'cardinality':   return 'cardinality';
    case 'percentile':    return 'percentiles';
    case 'date_histogram': return 'date_histogram';
    case 'terms':         return 'terms';
    case 'filters':       return 'filters';
    case 'range':         return 'range';
    case 'intervals':     return 'histogram';
    default:
      return op as AggConfig['type'];
  }
}

export function columnsToAggConfigs(columns: DatasourceColumn[]): AggConfig[] {
  return columns.map((col) => {
    const aggType = operationTypeToAggType(col.operationType);
    const schema: 'bucket' | 'metric' = col.isBucketed ? 'bucket' : 'metric';

    const params: Record<string, unknown> = { ...col.params };
    // For field-based aggs, inject the field name
    if (col.operationType !== 'count' && col.operationType !== 'filters') {
      params.field = col.sourceField;
    }

    return {
      id: col.columnId,
      type: aggType,
      enabled: true,
      schema,
      params,
      label: col.label,
    };
  });
}

export function createLayer(indexPatternId: string): DatasourceLayer {
  return {
    layerId: generateId(),
    columns: [],
    indexPatternId,
  };
}

export function addColumn(
  layer: DatasourceLayer,
  operationType: OperationType,
  sourceField: string,
  label?: string,
): DatasourceLayer {
  const isBucketed =
    operationType === 'date_histogram' ||
    operationType === 'terms' ||
    operationType === 'filters' ||
    operationType === 'range' ||
    operationType === 'intervals';

  // Infer a simple dataType from operationType / field
  let dataType = 'number';
  if (operationType === 'date_histogram') {
    dataType = 'date';
  } else if (operationType === 'terms' || operationType === 'filters') {
    dataType = 'string';
  }

  const newColumn: DatasourceColumn = {
    columnId: generateId(),
    operationType,
    sourceField,
    label,
    isBucketed,
    dataType,
  };

  return {
    ...layer,
    columns: [...layer.columns, newColumn],
  };
}

export function removeColumn(layer: DatasourceLayer, columnId: string): DatasourceLayer {
  return {
    ...layer,
    columns: layer.columns.filter((col) => col.columnId !== columnId),
  };
}

export function generateId(): string {
  return crypto.randomUUID?.() ?? `col-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

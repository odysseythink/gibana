import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPanel,
  EuiTitle,
  EuiSpacer,
  EuiAccordion,
  EuiListGroup,
  EuiListGroupItem,
  EuiIcon,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiText,
} from '@elastic/eui';
import { http } from '../../../services/http';
import { SearchService } from '../../data/search/search_service';
import type { FieldInfo } from '../types';

interface DataPanelProps {
  indexPatternId: string;
  onFieldClick: (field: FieldInfo) => void;
}

const searchService = new SearchService(http);

function fieldTypeIcon(type: string): string {
  switch (type) {
    case 'date':
      return 'calendar';
    case 'number':
      return 'number';
    case 'string':
      return 'string';
    case 'boolean':
      return 'tokenBoolean';
    case 'geo':
      return 'globe';
    case 'ip':
      return 'tokenIP';
    default:
      return 'questionInCircle';
  }
}

const FIELD_TYPE_ORDER: Record<string, number> = {
  date: 0,
  number: 1,
  string: 2,
  boolean: 3,
  geo: 4,
  ip: 5,
  unknown: 99,
};

function groupFieldsByType(fields: FieldInfo[]): Map<string, FieldInfo[]> {
  const groups = new Map<string, FieldInfo[]>();
  for (const field of fields) {
    const type = field.type || 'unknown';
    if (!groups.has(type)) {
      groups.set(type, []);
    }
    groups.get(type)!.push(field);
  }
  return groups;
}

export function DataPanel({ indexPatternId, onFieldClick }: DataPanelProps) {
  const {
    data: fields,
    isLoading,
    isError,
    error,
  } = useQuery<FieldInfo[], Error>({
    queryKey: ['field_caps', indexPatternId],
    queryFn: async () => {
      if (!indexPatternId) return [];
      const caps = await searchService.fieldCaps(indexPatternId);
      return searchService.extractFields(caps);
    },
    enabled: Boolean(indexPatternId),
  });

  const groupedFields = useMemo(() => {
    if (!fields) return new Map<string, FieldInfo[]>();
    return groupFieldsByType(fields);
  }, [fields]);

  const sortedTypes = useMemo(
    () =>
      Array.from(groupedFields.keys()).sort(
        (a, b) => (FIELD_TYPE_ORDER[a] ?? 50) - (FIELD_TYPE_ORDER[b] ?? 50)
      ),
    [groupedFields]
  );

  if (!indexPatternId) {
    return (
      <EuiPanel paddingSize="m">
        <EuiText size="s" color="subdued">
          <p>Select a data view to see fields.</p>
        </EuiText>
      </EuiPanel>
    );
  }

  if (isLoading) {
    return (
      <EuiPanel paddingSize="m">
        <EuiLoadingSpinner size="m" />
      </EuiPanel>
    );
  }

  if (isError) {
    return (
      <EuiPanel paddingSize="m">
        <EuiCallOut
          title="Failed to load fields"
          color="danger"
          iconType="alert"
          size="s"
        >
          <p>{(error as Error)?.message ?? 'Unknown error'}</p>
        </EuiCallOut>
      </EuiPanel>
    );
  }

  return (
    <EuiPanel paddingSize="s" style={{ height: '100%', overflowY: 'auto' }}>
      <EuiTitle size="xs">
        <h3>Fields</h3>
      </EuiTitle>
      <EuiSpacer size="s" />
      {sortedTypes.map((type) => {
        const typeFields = groupedFields.get(type) ?? [];
        return (
          <EuiAccordion
            key={type}
            id={`field-group-${type}`}
            buttonContent={
              <EuiFlexGroupInline type={type} count={typeFields.length} />
            }
            initialIsOpen={type === 'date' || type === 'number'}
            paddingSize="none"
          >
            <EuiListGroup gutterSize="none" flush>
              {typeFields.map((field) => (
                <EuiListGroupItem
                  key={field.name}
                  label={field.name}
                  icon={<EuiIcon type={fieldTypeIcon(field.type)} size="s" />}
                  size="s"
                  onClick={() => onFieldClick(field)}
                  style={{ cursor: 'pointer' }}
                />
              ))}
            </EuiListGroup>
          </EuiAccordion>
        );
      })}
      {sortedTypes.length === 0 && (
        <EuiText size="s" color="subdued">
          <p>No fields found.</p>
        </EuiText>
      )}
    </EuiPanel>
  );
}

function EuiFlexGroupInline({
  type,
  count,
}: {
  type: string;
  count: number;
}) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <EuiIcon type={fieldTypeIcon(type)} size="s" />
      <span style={{ textTransform: 'capitalize' }}>{type}</span>
      <span style={{ color: '#6a717d', marginLeft: 4 }}>({count})</span>
    </span>
  );
}

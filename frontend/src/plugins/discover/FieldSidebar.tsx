import React, { useState, useMemo } from 'react';
import {
  EuiPanel,
  EuiFieldSearch,
  EuiSpacer,
  EuiIcon,
  EuiText,
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { FieldInfo } from './service';

interface FieldSidebarProps {
  fields: FieldInfo[];
  activeColumns: string[];
  onToggleColumn: (field: string) => void;
}

const typeIcons: Record<string, string> = {
  text: 'tokenString',
  keyword: 'tokenKeyword',
  long: 'tokenNumber',
  integer: 'tokenNumber',
  double: 'tokenNumber',
  float: 'tokenNumber',
  date: 'tokenDate',
  boolean: 'tokenBoolean',
  object: 'tokenObject',
  geo_point: 'tokenGeo',
  ip: 'tokenIP',
};

export function FieldSidebar({ fields, activeColumns, onToggleColumn }: FieldSidebarProps) {
  const [filter, setFilter] = useState('');

  const { selected, available } = useMemo(() => {
    const q = filter.toLowerCase();
    const matches = fields.filter(f => f.name.toLowerCase().includes(q));
    return {
      selected: matches.filter(f => activeColumns.includes(f.name)),
      available: matches.filter(f => !activeColumns.includes(f.name)),
    };
  }, [fields, activeColumns, filter]);

  return (
    <EuiPanel paddingSize="s" hasBorder>
      <EuiFieldSearch
        placeholder="Filter fields"
        value={filter}
        onChange={e => setFilter(e.target.value)}
        fullWidth
        compressed
      />
      <EuiSpacer size="s" />

      {selected.length > 0 && (
        <>
          <EuiText size="xs" color="subdued">
            <strong>Selected ({selected.length})</strong>
          </EuiText>
          <EuiSpacer size="xs" />
          {selected.map(f => (
            <FieldRow
              key={f.name}
              field={f}
              active
              onClick={() => onToggleColumn(f.name)}
            />
          ))}
          <EuiSpacer size="s" />
        </>
      )}

      <EuiText size="xs" color="subdued">
        <strong>Available ({available.length})</strong>
      </EuiText>
      <EuiSpacer size="xs" />
      <div style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
        {available.map(f => (
          <FieldRow
            key={f.name}
            field={f}
            active={false}
            onClick={() => onToggleColumn(f.name)}
          />
        ))}
      </div>
    </EuiPanel>
  );
}

function FieldRow({ field, active, onClick }: { field: FieldInfo; active: boolean; onClick: () => void }) {
  const icon = typeIcons[field.type] || 'tokenString';
  return (
    <EuiFlexGroup gutterSize="xs" alignItems="center" responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiIcon type={icon} size="s" />
      </EuiFlexItem>
      <EuiFlexItem>
        <EuiText size="xs" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {field.name}
        </EuiText>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiButtonIcon
          iconType={active ? 'cross' : 'plusInCircle'}
          size="xs"
          color={active ? 'danger' : 'primary'}
          onClick={onClick}
          aria-label={active ? 'Remove column' : 'Add column'}
        />
      </EuiFlexItem>
    </EuiFlexGroup>
  );
}

// frontend/src/plugins/logs/LogsExplorerPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFieldSearch,
  EuiSpacer,
  EuiSelect,
  EuiSwitch,
  EuiFilterGroup,
  EuiFilterButton,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiButton,
  EuiText,
  EuiBadge,
  EuiCallOut,
} from '@elastic/eui';
import { search, fieldCaps, extractFields, SearchHit } from '../discover/service';
import { listDataViews } from '../data_views/service';
import { useChrome } from '../../services/chrome';

const LOG_LEVELS = ['error', 'warn', 'info', 'debug'];

const LEVEL_COLORS: Record<string, string> = {
  error: '#BD271E',
  warn: '#F5A700',
  info: '#006BB8',
  debug: '#69707D',
};

export default function LogsExplorerPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const [dataViewId, setDataViewId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [enabledLevels, setEnabledLevels] = useState<Set<string>>(new Set(LOG_LEVELS));
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'Logs' },
    ]);
  }, [setBreadcrumbs]);

  const { data: dataViews = [] } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  useEffect(() => {
    if (!dataViewId && dataViews.length > 0) {
      setDataViewId(dataViews[0].id!);
    }
  }, [dataViews, dataViewId]);

  const selectedView = dataViews.find(dv => dv.id === dataViewId);
  const indexPattern = selectedView?.title || '';
  const timeField = selectedView?.timeFieldName;

  const { data: caps } = useQuery({
    queryKey: ['fieldCaps', indexPattern],
    queryFn: () => fieldCaps(indexPattern),
    enabled: !!indexPattern,
  });

  const searchableFields = useMemo(() => {
    if (!caps) return [] as string[];
    return extractFields(caps).filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name);
  }, [caps]);

  const logQuery = useMemo(() => {
    const must: any[] = [];
    const filter: any[] = [];
    const should: any[] = [];

    if (query.trim()) {
      must.push({
        query_string: {
          query,
          fields: searchableFields.length > 0 ? searchableFields : ['message'],
        },
      });
    }

    // Level filter: if a subset of levels is selected, build a should clause
    const selected = Array.from(enabledLevels);
    if (selected.length > 0 && selected.length < LOG_LEVELS.length) {
      for (const level of selected) {
        should.push({ match: { level } });
      }
    }

    let esQuery: any;
    if (must.length === 0 && filter.length === 0 && should.length === 0) {
      esQuery = { match_all: {} };
    } else {
      const boolClause: any = { must, filter };
      if (should.length > 0) {
        boolClause.should = should;
        boolClause.minimum_should_match = 1;
      }
      esQuery = { bool: boolClause };
    }

    return {
      query: esQuery,
      size: 500,
      sort: timeField ? [{ [timeField]: { order: 'desc' as const } }] : undefined,
    };
  }, [query, enabledLevels, searchableFields, timeField]);

  const { data: results, isLoading, error } = useQuery({
    queryKey: ['logs-search', indexPattern, logQuery],
    queryFn: () => search(indexPattern, logQuery),
    enabled: !!indexPattern,
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const toggleLevel = (level: string) => {
    setEnabledLevels(prev => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });
  };

  if (dataViews.length === 0) {
    return (
      <EuiPageTemplate.Section>
        <EuiEmptyPrompt
          iconType="logsApp"
          title={<h2>No data views yet</h2>}
          body={<p>Create a data view pointing at your log index to start exploring logs.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/management/kibana/dataViews/create')}>Create data view</EuiButton>}
        />
      </EuiPageTemplate.Section>
    );
  }

  const hits: SearchHit[] = results?.hits.hits || [];

  return (
    <EuiPageTemplate.Section paddingSize="s">
      <EuiFlexGroup alignItems="center" gutterSize="s">
        <EuiFlexItem grow={false}>
          <EuiTitle size="s"><h1>Logs Explorer</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiSelect
            options={dataViews.map(dv => ({ value: dv.id!, text: dv.name || dv.title }))}
            value={dataViewId}
            onChange={e => setDataViewId(e.target.value)}
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFieldSearch
            placeholder="Search logs... (e.g., 'error connection refused')"
            value={query}
            onChange={e => setQuery(e.target.value)}
            isClearable
            fullWidth
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiSwitch
            label="Live tail"
            checked={autoRefresh}
            onChange={e => setAutoRefresh(e.target.checked)}
          />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />

      <EuiFlexGroup alignItems="center" gutterSize="s">
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">Levels:</EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFilterGroup>
            {LOG_LEVELS.map(level => (
              <EuiFilterButton
                key={level}
                hasActiveFilters={enabledLevels.has(level)}
                onClick={() => toggleLevel(level)}
              >
                {level}
              </EuiFilterButton>
            ))}
          </EuiFilterGroup>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiText size="xs" color="subdued">
            {hits.length} / {results?.hits.total.value || 0} hits
          </EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />

      {error && (
        <EuiCallOut color="danger" title="Search failed" iconType="alert" size="s">
          <p>{(error as Error).message}</p>
        </EuiCallOut>
      )}
      {isLoading && <EuiLoadingSpinner size="xl" />}

      {!isLoading && !error && hits.length === 0 && (
        <EuiEmptyPrompt iconType="search" title={<h3>No logs found</h3>} body={<p>Try adjusting your query or level filters.</p>} />
      )}

      {hits.length > 0 && (
        <div style={{ fontFamily: 'monospace', fontSize: 12, maxHeight: 'calc(100vh - 260px)', overflowY: 'auto', border: '1px solid #d3dae6', borderRadius: 4 }}>
          {hits.map(hit => {
            const src = hit._source || {};
            const level = String(src.level || '').toLowerCase();
            const color = LEVEL_COLORS[level];
            return (
              <div
                key={hit._id}
                style={{
                  padding: '4px 8px',
                  borderBottom: '1px solid #f0f2f7',
                  borderLeft: color ? `4px solid ${color}` : '4px solid transparent',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={JSON.stringify(src, null, 2)}
              >
                <span style={{ color: '#69707D', marginRight: 8 }}>
                  {src['@timestamp'] ? new Date(src['@timestamp']).toLocaleTimeString() : '--:--:--'}
                </span>
                {level && (
                  <EuiBadge color={color || 'hollow'} style={{ marginRight: 8, minWidth: 50, textAlign: 'center' }}>
                    {level.toUpperCase()}
                  </EuiBadge>
                )}
                {src.host && <span style={{ color: '#0077b6', marginRight: 8 }}>[{src.host}]</span>}
                <span>{src.message || JSON.stringify(src)}</span>
              </div>
            );
          })}
        </div>
      )}
    </EuiPageTemplate.Section>
  );
}

// frontend/src/plugins/dashboard/panels/SavedSearchPanel.tsx
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EuiLoadingSpinner, EuiCallOut, EuiText } from '@elastic/eui';
import { getSavedSearch, search, fieldCaps, extractFields } from '../../discover/service';
import { listDataViews } from '../../data_views/service';
import { buildQuery } from '../../discover/query';
import { DiscoverState } from '../../discover/state';

interface Props {
  savedSearchId: string;
  timeRange?: { from: string; to: string };
  query?: string;
}

export function SavedSearchPanel({ savedSearchId, timeRange, query: dashQuery }: Props) {
  const { data: savedSearch, isLoading: loadingSS, error: ssError } = useQuery({
    queryKey: ['saved-search', savedSearchId],
    queryFn: () => getSavedSearch(savedSearchId),
  });

  const { data: dataViews = [] } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  const selectedView = dataViews.find(dv => dv.id === savedSearch?.dataViewId);
  const indexPattern = selectedView?.title || '';
  const timeField = selectedView?.timeFieldName || null;

  const { data: caps } = useQuery({
    queryKey: ['fieldCaps', indexPattern],
    queryFn: () => fieldCaps(indexPattern),
    enabled: !!indexPattern,
  });

  const searchableFields = useMemo(() => {
    if (!caps) return [];
    return extractFields(caps).filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name);
  }, [caps]);

  const discoverState: DiscoverState | null = useMemo(() => {
    if (!savedSearch) return null;
    return {
      dataViewId: savedSearch.dataViewId,
      query: dashQuery || savedSearch.query || '',
      filters: savedSearch.filters || [],
      timeRange: timeRange || savedSearch.timeRange || { from: 'now-15m', to: 'now' },
      columns: savedSearch.columns || ['_source'],
      sort: savedSearch.sort || [],
      interval: 'auto',
    };
  }, [savedSearch, dashQuery, timeRange]);

  const esQuery = useMemo(() => {
    if (!discoverState) return null;
    return { ...buildQuery(discoverState, timeField, searchableFields), size: 20 };
  }, [discoverState, timeField, searchableFields]);

  const { data: results, isLoading: loadingResults, error: searchError } = useQuery({
    queryKey: ['panel-search', indexPattern, esQuery],
    queryFn: () => search(indexPattern, esQuery!),
    enabled: !!indexPattern && !!esQuery,
  });

  if (loadingSS || loadingResults) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><EuiLoadingSpinner size="l" /></div>;
  if (ssError) return <EuiCallOut color="danger" title="Saved search not found" size="s"><p>{(ssError as Error).message}</p></EuiCallOut>;
  if (searchError) return <EuiCallOut color="danger" title="Search failed" size="s"><p>{(searchError as Error).message}</p></EuiCallOut>;

  const hits = results?.hits.hits || [];

  return (
    <div style={{ padding: 8, overflow: 'auto', height: '100%' }}>
      <EuiText size="xs" color="subdued">
        {results?.hits.total.value || 0} hits
      </EuiText>
      <table style={{ width: '100%', fontSize: 11, fontFamily: 'monospace', borderCollapse: 'collapse' }}>
        <tbody>
          {hits.map((hit: any) => (
            <tr key={hit._id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: 4, verticalAlign: 'top' }}>
                {Object.entries(hit._source)
                  .slice(0, 4)
                  .map(([k, v]) => (
                    <span key={k} style={{ marginRight: 8 }}>
                      <strong>{k}:</strong> {typeof v === 'object' ? JSON.stringify(v).slice(0, 50) : String(v).slice(0, 80)}
                    </span>
                  ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

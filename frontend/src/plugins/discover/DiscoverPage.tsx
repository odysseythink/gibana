import React, { useEffect, useReducer, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiFlexGroup,
  EuiFlexItem,
  EuiEmptyPrompt,
  EuiButton,
  EuiLoadingSpinner,
  EuiSpacer,
  EuiSelect,
} from '@elastic/eui';
import { DiscoverState, defaultState, reduce } from './state';
import { buildQuery, buildHistogramQuery, autoInterval } from './query';
import { search, fieldCaps, extractFields, FieldInfo, SavedSearch } from './service';
import { listDataViews } from '../data_views/service';
import { parseSearchParams, buildSearchString } from './urlState';
import { useChrome } from '../../services/chrome';
import { QueryBar } from './QueryBar';
import { TimePicker } from './TimePicker';
import { FilterBar } from './FilterBar';
import { FieldSidebar } from './FieldSidebar';
import { Histogram } from './Histogram';
import { DocTable } from './DocTable';
import { SavedSearchMenu } from './SavedSearchMenu';

export default function DiscoverPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  const initialState = useMemo<DiscoverState>(() => {
    const { g, a } = parseSearchParams(location.search);
    return {
      ...defaultState,
      dataViewId: a?.index || null,
      query: a?.query || '',
      filters: a?.filters || [],
      columns: a?.columns || ['_source'],
      sort: a?.sort || [],
      timeRange: g?.time || defaultState.timeRange,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [state, dispatch] = useReducer(reduce, initialState);
  const [currentSavedSearchId, setCurrentSavedSearchId] = useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = useState<string>('');

  const handleLoadSavedSearch = (ss: SavedSearch) => {
    dispatch({ type: 'SET_DATA_VIEW', id: ss.dataViewId });
    dispatch({ type: 'SET_QUERY', query: ss.query });
    ss.filters.forEach(f => dispatch({ type: 'ADD_FILTER', filter: f }));
    if (ss.timeRange) dispatch({ type: 'SET_TIME_RANGE', range: ss.timeRange });
    setCurrentSavedSearchId(ss.id!);
    setCurrentTitle(ss.title);
  };

  useEffect(() => {
    setBreadcrumbs([{ text: 'Discover' }]);
  }, [setBreadcrumbs]);

  useEffect(() => {
    const qs = buildSearchString(
      { time: state.timeRange },
      {
        query: state.query,
        filters: state.filters,
        columns: state.columns,
        index: state.dataViewId || undefined,
        sort: state.sort,
      }
    );
    const newSearch = `?${qs}`;
    if (newSearch !== location.search) {
      navigate({ pathname: location.pathname, search: newSearch }, { replace: true });
    }
  }, [state, navigate, location.pathname, location.search]);

  const { data: dataViews = [], isLoading: loadingViews } = useQuery({
    queryKey: ['dataViews'],
    queryFn: listDataViews,
  });

  useEffect(() => {
    if (!state.dataViewId && dataViews.length > 0) {
      dispatch({ type: 'SET_DATA_VIEW', id: dataViews[0].id! });
    }
  }, [dataViews, state.dataViewId]);

  const selectedView = dataViews.find(dv => dv.id === state.dataViewId);
  const timeField = selectedView?.timeFieldName || null;
  const indexPattern = selectedView?.title || '';

  const { data: caps } = useQuery({
    queryKey: ['fieldCaps', indexPattern],
    queryFn: () => fieldCaps(indexPattern),
    enabled: !!indexPattern,
  });

  const fields: FieldInfo[] = useMemo(() => (caps ? extractFields(caps) : []), [caps]);

  // Text/keyword fields are the only fields the query bar can search against.
  // Passed to buildQuery so query_string gets an explicit `fields` array
  // (Elastigo returns 0 hits when fields is omitted or set to `*`).
  const searchableFields = useMemo(
    () => fields.filter(f => f.type === 'text' || f.type === 'keyword').map(f => f.name),
    [fields],
  );

  const searchQuery = useMemo(
    () => buildQuery(state, timeField, searchableFields),
    [state, timeField, searchableFields],
  );
  const { data: results, isLoading: loadingResults, error: searchError } = useQuery({
    queryKey: ['discover-search', indexPattern, searchQuery],
    queryFn: () => search(indexPattern, searchQuery),
    enabled: !!indexPattern,
  });

  const histogramQuery = useMemo(
    () =>
      timeField
        ? buildHistogramQuery(
            state,
            timeField,
            autoInterval(new Date(), new Date()),
            searchableFields,
          )
        : null,
    [state, timeField, searchableFields],
  );
  const { data: histogramResults } = useQuery({
    queryKey: ['discover-histogram', indexPattern, histogramQuery],
    queryFn: () => search(indexPattern, histogramQuery!),
    enabled: !!indexPattern && !!histogramQuery,
  });

  if (loadingViews) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  if (dataViews.length === 0) {
    return (
      <EuiPageTemplate.Section>
        <EuiEmptyPrompt
          iconType="indexPatternApp"
          title={<h2>No data views yet</h2>}
          body={<p>Create a data view to start exploring your data in Discover.</p>}
          actions={
            <EuiButton fill onClick={() => navigate('/app/management/kibana/dataViews/create')}>
              Create data view
            </EuiButton>
          }
        />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section paddingSize="s">
      <EuiFlexGroup gutterSize="s" alignItems="center">
        <EuiFlexItem grow={false}>
          <EuiSelect
            options={dataViews.map(dv => ({ value: dv.id!, text: dv.name || dv.title }))}
            value={state.dataViewId || ''}
            onChange={e => dispatch({ type: 'SET_DATA_VIEW', id: e.target.value })}
            aria-label="Data view"
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <SavedSearchMenu
            state={state}
            currentSavedSearchId={currentSavedSearchId}
            currentTitle={currentTitle}
            onLoad={handleLoadSavedSearch}
            onTitleChange={setCurrentTitle}
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <QueryBar value={state.query} onSubmit={q => dispatch({ type: 'SET_QUERY', query: q })} />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <TimePicker
            value={state.timeRange}
            onChange={range => dispatch({ type: 'SET_TIME_RANGE', range })}
          />
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="s" />

      <FilterBar
        filters={state.filters}
        onRemove={i => dispatch({ type: 'REMOVE_FILTER', index: i })}
      />

      <EuiSpacer size="s" />

      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem grow={false} style={{ width: 260 }}>
          <FieldSidebar
            fields={fields}
            activeColumns={state.columns.filter(c => c !== '_source')}
            onToggleColumn={field => dispatch({ type: 'TOGGLE_COLUMN', field })}
          />
        </EuiFlexItem>
        <EuiFlexItem>
          {histogramResults?.aggregations?.histogram && (
            <>
              <Histogram buckets={histogramResults.aggregations.histogram.buckets} />
              <EuiSpacer size="s" />
            </>
          )}
          <DocTable
            hits={results?.hits.hits || []}
            columns={state.columns}
            loading={loadingResults}
            error={searchError ? (searchError as Error).message : null}
            total={results?.hits.total.value || 0}
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

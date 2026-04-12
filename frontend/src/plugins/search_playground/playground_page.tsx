// frontend/src/plugins/search_playground/playground_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiFieldText,
  EuiTextArea,
  EuiButton,
  EuiSelect,
  EuiCode,
  EuiCallOut,
  EuiText,
  EuiHorizontalRule,
  EuiBadge,
  EuiFormRow,
  EuiSwitch,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

interface SearchResult {
  _index: string;
  _id: string;
  _score: number;
  _source: Record<string, unknown>;
}

const SEARCH_TYPES = [
  { value: 'bm25', text: 'BM25 (Keyword)' },
  { value: 'semantic', text: 'Semantic (Dense vector)' },
  { value: 'hybrid', text: 'Hybrid (BM25 + Semantic)' },
];

export default function PlaygroundPage() {
  const { setBreadcrumbs } = useChrome();
  const [index, setIndex] = useState('');
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('bm25');
  const [vectorField, setVectorField] = useState('embedding');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [took, setTook] = useState<number | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Playground' }]);
  }, [setBreadcrumbs]);

  const buildBody = () => {
    if (searchType === 'bm25') {
      return {
        query: {
          multi_match: {
            query,
            type: 'best_fields',
          },
        },
      };
    }
    if (searchType === 'semantic') {
      return {
        query: {
          semantic: {
            field: vectorField,
            query,
          },
        },
      };
    }
    // hybrid
    return {
      query: {
        bool: {
          should: [
            { multi_match: { query, type: 'best_fields', boost: 0.5 } },
            { semantic: { field: vectorField, query, boost: 0.5 } },
          ],
        },
      },
    };
  };

  const handleSearch = async () => {
    if (!index || !query) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await http.fetch<{ hits: { hits: SearchResult[]; total: { value: number } }; took: number }>(
        '/internal/search/es',
        { method: 'POST', body: { index, body: buildBody() } }
      );
      setResults(resp.hits.hits);
      setTook(resp.took);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l">
        <h1>Search Playground</h1>
      </EuiTitle>
      <EuiText color="subdued">
        <p>Interactively test search queries against your Elasticsearch indices.</p>
      </EuiText>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        {/* Left: config */}
        <EuiFlexItem grow={2}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Query Configuration</h3></EuiTitle>
            <EuiSpacer size="m" />

            <EuiFormRow label="Index">
              <EuiFieldText
                placeholder="e.g. my-index"
                value={index}
                onChange={(e) => setIndex(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />

            <EuiFormRow label="Search type">
              <EuiSelect
                options={SEARCH_TYPES}
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />

            <EuiFormRow label="Query">
              <EuiTextArea
                rows={4}
                placeholder="Enter search query..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />

            <EuiSwitch
              label="Advanced options"
              checked={showAdvanced}
              onChange={(e) => setShowAdvanced(e.target.checked)}
            />

            {showAdvanced && (
              <>
                <EuiSpacer size="m" />
                <EuiFormRow label="Vector field (for semantic/hybrid)">
                  <EuiFieldText
                    value={vectorField}
                    onChange={(e) => setVectorField(e.target.value)}
                  />
                </EuiFormRow>
              </>
            )}

            <EuiSpacer size="l" />
            <EuiButton
              fill
              isLoading={loading}
              isDisabled={!index || !query}
              onClick={handleSearch}
              iconType="search"
            >
              Run Search
            </EuiButton>
          </EuiPanel>
        </EuiFlexItem>

        {/* Right: results */}
        <EuiFlexItem grow={3}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
              <EuiFlexItem>
                <EuiTitle size="s"><h3>Results</h3></EuiTitle>
              </EuiFlexItem>
              {took !== null && (
                <EuiFlexItem grow={false}>
                  <EuiBadge color="hollow">{took} ms</EuiBadge>
                </EuiFlexItem>
              )}
            </EuiFlexGroup>
            <EuiHorizontalRule margin="s" />

            {error && (
              <EuiCallOut title="Search error" color="danger" iconType="alert">
                <p>{error}</p>
              </EuiCallOut>
            )}

            {!error && results.length === 0 && !loading && (
              <EuiText color="subdued" textAlign="center">
                <p>Run a query to see results here.</p>
              </EuiText>
            )}

            {results.map((hit) => (
              <EuiPanel key={hit._id} hasBorder paddingSize="m" style={{ marginBottom: 8 }}>
                <EuiFlexGroup alignItems="center" gutterSize="s">
                  <EuiFlexItem>
                    <EuiText size="s">
                      <strong>{hit._id}</strong>
                      <span style={{ marginLeft: 8, color: '#6a6f75' }}>{hit._index}</span>
                    </EuiText>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiBadge color="primary">score: {hit._score?.toFixed(3) ?? 'n/a'}</EuiBadge>
                  </EuiFlexItem>
                </EuiFlexGroup>
                <EuiSpacer size="xs" />
                <EuiCode language="json">
                  {JSON.stringify(hit._source, null, 2)}
                </EuiCode>
              </EuiPanel>
            ))}
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

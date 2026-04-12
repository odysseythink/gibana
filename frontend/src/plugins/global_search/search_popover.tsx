// frontend/src/plugins/global_search/search_popover.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  EuiFieldSearch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
  EuiLink,
  EuiLoadingSpinner,
  EuiPopover,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import { http } from '../../services/http';

interface SearchResult {
  id: string;
  type: string;
  title: string;
  url: string;
}

const TYPE_ICONS: Record<string, string> = {
  dashboard: 'dashboardApp',
  visualization: 'visualizeApp',
  search: 'discoverApp',
  'data-view': 'indexPatternApp',
  default: 'document',
};

async function searchSavedObjects(query: string): Promise<SearchResult[]> {
  if (!query.trim()) return [];
  try {
    const res = await http.fetch<{ saved_objects: Array<{ id: string; type: string; attributes: any }> }>(
      `/api/saved_objects/_find?search=${encodeURIComponent(query)}&search_fields=title&per_page=10`
    );
    return (res.saved_objects ?? []).map((so) => ({
      id: so.id,
      type: so.type,
      title: so.attributes?.title ?? so.id,
      url: `/app/${so.type}/${so.id}`,
    }));
  } catch {
    return [];
  }
}

export function GlobalSearchPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Open on Cmd+/ or Ctrl+/
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setIsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleSearch = useCallback(async (value: string) => {
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    const found = await searchSavedObjects(value);
    setResults(found);
    setIsLoading(false);
  }, []);

  const button = (
    <EuiFieldSearch
      placeholder="Search... (⌘/)"
      value={query}
      onChange={(e) => handleSearch(e.target.value)}
      onFocus={() => setIsOpen(true)}
      compressed
      style={{ width: 220 }}
    />
  );

  return (
    <EuiPopover
      button={button}
      isOpen={isOpen && (results.length > 0 || isLoading)}
      closePopover={() => setIsOpen(false)}
      anchorPosition="downLeft"
      panelPaddingSize="m"
      style={{ minWidth: 320 }}
    >
      {isLoading ? (
        <EuiLoadingSpinner size="m" />
      ) : (
        <>
          {results.length === 0 && query ? (
            <EuiText size="s" color="subdued"><p>No results for &ldquo;{query}&rdquo;</p></EuiText>
          ) : (
            results.map((r) => (
              <EuiFlexGroup key={r.id} gutterSize="s" alignItems="center" style={{ marginBottom: 6 }}>
                <EuiFlexItem grow={false}>
                  <EuiIcon type={TYPE_ICONS[r.type] ?? TYPE_ICONS.default} size="s" />
                </EuiFlexItem>
                <EuiFlexItem>
                  <EuiLink href={r.url} onClick={() => setIsOpen(false)}>
                    {r.title}
                  </EuiLink>
                  <EuiText size="xs" color="subdued">{r.type}</EuiText>
                </EuiFlexItem>
              </EuiFlexGroup>
            ))
          )}
        </>
      )}
    </EuiPopover>
  );
}

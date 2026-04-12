// frontend/src/plugins/search_profiler/profiler_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiButton,
  EuiCallOut,
  EuiCodeBlock,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiForm,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTextArea,
  EuiTitle,
} from '@elastic/eui';
import { http } from '../../services/http';
import { useChrome } from '../../services/chrome';

const DEFAULT_QUERY = JSON.stringify({
  query: {
    match: { message: 'elasticsearch' },
  },
}, null, 2);

export default function SearchProfilerPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Dev Tools', href: '/app/dev_tools' },
      { text: 'Search Profiler' },
    ]);
  }, [setBreadcrumbs]);

  const [index, setIndex] = useState('*');
  const [queryJson, setQueryJson] = useState(DEFAULT_QUERY);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runProfile = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      let queryBody: any = {};
      try { queryBody = JSON.parse(queryJson); } catch { throw new Error('Invalid JSON query'); }
      const body = { ...queryBody, profile: true };
      const path = `_search%2F${encodeURIComponent(index)}`;
      const res = await http.fetch<any>(`/api/console/proxy?path=${path}&method=POST`, {
        method: 'POST',
        body,
      });
      setResult(res);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const profile = result?.profile ?? null;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Search Profiler</h1></EuiTitle>
      <EuiSpacer />
      <EuiForm>
        <EuiFormRow label="Index" fullWidth>
          <EuiFieldText
            value={index}
            onChange={(e) => setIndex(e.target.value)}
            placeholder="index-name or *"
            fullWidth
          />
        </EuiFormRow>
        <EuiFormRow label="Query (JSON)" fullWidth>
          <EuiTextArea
            value={queryJson}
            onChange={(e) => setQueryJson(e.target.value)}
            rows={10}
            fullWidth
            style={{ fontFamily: 'monospace', fontSize: 12 }}
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={runProfile} isLoading={isLoading}>
              Profile
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
      <EuiSpacer />
      {isLoading && <EuiLoadingSpinner size="xl" />}
      {error && (
        <EuiCallOut title="Profile failed" color="danger" iconType="alert">
          <p>{error}</p>
        </EuiCallOut>
      )}
      {profile && (
        <>
          <EuiTitle size="s"><h2>Profile Results</h2></EuiTitle>
          <EuiSpacer size="s" />
          <EuiCodeBlock language="json" isCopyable overflowHeight={500}>
            {JSON.stringify(profile, null, 2)}
          </EuiCodeBlock>
        </>
      )}
    </EuiPageTemplate.Section>
  );
}

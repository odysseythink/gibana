// frontend/src/plugins/painless_lab/painless_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiButton,
  EuiCallOut,
  EuiCodeBlock,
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

const DEFAULT_SCRIPT = `int total = 0;
for (int i = 0; i < doc['price'].length; i++) {
  total += doc['price'][i];
}
return total;`;

const DEFAULT_CONTEXT = JSON.stringify({
  index: 'sales',
  query: { match_all: {} },
  document: { price: [10, 20, 30] },
}, null, 2);

export default function PainlessLabPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Dev Tools', href: '/app/dev_tools' },
      { text: 'Painless Lab' },
    ]);
  }, [setBreadcrumbs]);

  const [script, setScript] = useState(DEFAULT_SCRIPT);
  const [contextJson, setContextJson] = useState(DEFAULT_CONTEXT);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const execute = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      let ctx: any = {};
      try { ctx = JSON.parse(contextJson); } catch { /* ignore */ }
      const body = {
        script: {
          source: script,
        },
        context: 'filter',
        context_setup: ctx,
      };
      const res = await http.fetch<any>('/api/console/proxy?path=_scripts%2Fpainless%2F_execute&method=POST', {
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

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Painless Lab</h1></EuiTitle>
      <EuiSpacer />
      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiForm>
            <EuiFormRow label="Painless script" fullWidth>
              <EuiTextArea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                rows={14}
                fullWidth
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
            </EuiFormRow>
          </EuiForm>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiForm>
            <EuiFormRow label="Context (JSON)" fullWidth>
              <EuiTextArea
                value={contextJson}
                onChange={(e) => setContextJson(e.target.value)}
                rows={14}
                fullWidth
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
            </EuiFormRow>
          </EuiForm>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiFlexGroup>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={execute} isLoading={isLoading}>
            Execute
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {isLoading && <EuiLoadingSpinner size="xl" />}
      {error && (
        <EuiCallOut title="Execution failed" color="danger" iconType="alert">
          <p>{error}</p>
        </EuiCallOut>
      )}
      {result && (
        <>
          <EuiTitle size="s"><h2>Output</h2></EuiTitle>
          <EuiSpacer size="s" />
          <EuiCodeBlock language="json" isCopyable>
            {JSON.stringify(result, null, 2)}
          </EuiCodeBlock>
        </>
      )}
    </EuiPageTemplate.Section>
  );
}

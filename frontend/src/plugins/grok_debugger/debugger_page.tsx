// frontend/src/plugins/grok_debugger/debugger_page.tsx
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

export default function GrokDebuggerPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Dev Tools', href: '/app/dev_tools' },
      { text: 'Grok Debugger' },
    ]);
  }, [setBreadcrumbs]);

  const [inputText, setInputText] = useState('55.3.244.1 GET /index.html 15824 0.043');
  const [grokPattern, setGrokPattern] = useState('%{IP:client} %{WORD:method} %{URIPATHPARAM:request} %{NUMBER:bytes} %{NUMBER:duration}');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const simulate = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const body = {
        pipeline: {
          description: 'grok debugger',
          processors: [
            {
              grok: {
                field: 'message',
                patterns: [grokPattern],
              },
            },
          ],
        },
        docs: [
          {
            _index: 'index',
            _id: '1',
            _source: { message: inputText },
          },
        ],
      };
      const res = await http.fetch<any>('/api/console/proxy?path=_ingest%2Fpipeline%2F_simulate&method=POST', {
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

  const fields = result?.docs?.[0]?.doc?._source ?? null;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Grok Debugger</h1></EuiTitle>
      <EuiSpacer />
      <EuiForm>
        <EuiFormRow label="Sample data" fullWidth>
          <EuiTextArea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={3}
            fullWidth
          />
        </EuiFormRow>
        <EuiFormRow label="Grok pattern" fullWidth>
          <EuiFieldText
            value={grokPattern}
            onChange={(e) => setGrokPattern(e.target.value)}
            fullWidth
          />
        </EuiFormRow>
        <EuiSpacer />
        <EuiFlexGroup>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={simulate} isLoading={isLoading}>
              Simulate
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiForm>
      <EuiSpacer />
      {isLoading && <EuiLoadingSpinner size="xl" />}
      {error && (
        <EuiCallOut title="Simulation failed" color="danger" iconType="alert">
          <p>{error}</p>
        </EuiCallOut>
      )}
      {fields && (
        <>
          <EuiTitle size="s"><h2>Extracted fields</h2></EuiTitle>
          <EuiSpacer size="s" />
          <EuiCodeBlock language="json" isCopyable>
            {JSON.stringify(fields, null, 2)}
          </EuiCodeBlock>
        </>
      )}
    </EuiPageTemplate.Section>
  );
}

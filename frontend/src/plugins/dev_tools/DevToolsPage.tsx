import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EuiPageTemplate, EuiFlexGroup, EuiFlexItem, EuiTitle, EuiSpacer, EuiButton, EuiText } from '@elastic/eui';
import { Editor } from './Editor';
import { Results } from './Results';
import { History, HistoryEntry } from './History';
import { parseRequests, findRequestAtLine } from './parser';
import { sendConsoleRequest } from './service';
import { useChrome } from '../../services/chrome';

const DEFAULT_EDITOR_VALUE = `GET /_cluster/health

GET /_cat/indices

POST /_search
{
  "query": {
    "match_all": {}
  }
}
`;

const HISTORY_KEY = 'gibana-devtools-history';
const EDITOR_KEY = 'gibana-devtools-editor';

export default function DevToolsPage() {
  const { setBreadcrumbs } = useChrome();
  const [value, setValue] = useState(() => localStorage.getItem(EDITOR_KEY) || DEFAULT_EDITOR_VALUE);
  const [cursorLine, setCursorLine] = useState(0);
  const [status, setStatus] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const valueRef = useRef(value);
  const cursorRef = useRef(cursorLine);

  useEffect(() => {
    valueRef.current = value;
    localStorage.setItem(EDITOR_KEY, value);
  }, [value]);

  useEffect(() => {
    cursorRef.current = cursorLine;
  }, [cursorLine]);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Dev Tools' }, { text: 'Console' }]);
  }, [setBreadcrumbs]);

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const handleSend = useCallback(async () => {
    const requests = parseRequests(valueRef.current);
    const req = findRequestAtLine(requests, cursorRef.current) || requests[0];
    if (!req) {
      setError('No request found. Type a line like "GET /_cluster/health".');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resp = await sendConsoleRequest(req.method, req.path, req.body);
      setStatus(resp.status);
      setResponseBody(resp.body);

      setHistory(prev => {
        const entry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          method: req.method,
          path: req.path,
          body: req.body,
          timestamp: Date.now(),
        };
        return [entry, ...prev].slice(0, 50);
      });
    } catch (err: any) {
      setError(err.message || 'Request failed');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSend]);

  const handleReplay = (entry: HistoryEntry) => {
    const snippet = `${entry.method} ${entry.path}${entry.body ? '\n' + entry.body : ''}`;
    setValue(prev => snippet + '\n\n' + prev);
  };

  const handleClearHistory = () => setHistory([]);

  return (
    <EuiPageTemplate.Section paddingSize="s">
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="s"><h1>Dev Tools — Console</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton iconType="play" fill size="s" onClick={handleSend} isLoading={loading}>
            Send (Ctrl+Enter)
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />
      <EuiText size="xs" color="subdued">
        Type ES REST commands like <code>GET /_cluster/health</code>. Multiple requests supported; place your cursor on one and press Ctrl+Enter.
      </EuiText>
      <EuiSpacer size="s" />

      <EuiFlexGroup gutterSize="s" style={{ height: 'calc(100vh - 220px)' }}>
        <EuiFlexItem grow={false} style={{ width: 200 }}>
          <History entries={history} onReplay={handleReplay} onClear={handleClearHistory} />
        </EuiFlexItem>
        <EuiFlexItem>
          <div style={{ border: '1px solid #d3dae6', borderRadius: 4, height: '100%' }}>
            <Editor value={value} onChange={setValue} onCursorLineChange={setCursorLine} />
          </div>
        </EuiFlexItem>
        <EuiFlexItem>
          <div style={{ border: '1px solid #d3dae6', borderRadius: 4, height: '100%' }}>
            <Results status={status} body={responseBody} loading={loading} error={error} />
          </div>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

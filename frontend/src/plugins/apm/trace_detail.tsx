import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiBadge,
  EuiToolTip,
} from '@elastic/eui';
import { getTrace, Span } from './service';
import { useChrome } from '../../services/chrome';

function WaterfallSpan({ span, totalMs, offsetMs }: { span: Span; totalMs: number; offsetMs: number }) {
  const left = totalMs > 0 ? (span.startMs / totalMs) * 100 : 0;
  const width = totalMs > 0 ? Math.max((span.durationMs / totalMs) * 100, 0.5) : 0.5;

  const color =
    span.type === 'db' ? '#00BFB3' :
    span.type === 'external' ? '#D36086' :
    span.type === 'app' ? '#0079A5' : '#6092C0';

  return (
    <div style={{ marginBottom: 4 }}>
      <EuiFlexGroup gutterSize="s" alignItems="center">
        <EuiFlexItem grow={false} style={{ minWidth: 220, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
          <EuiText size="xs">
            <span title={span.name}>{span.name}</span>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem>
          <div style={{ position: 'relative', height: 20, background: '#f5f7fa', borderRadius: 3 }}>
            <EuiToolTip content={`${span.durationMs.toFixed(2)} ms — ${span.type}${span.subtype ? '/' + span.subtype : ''}`}>
              <div
                style={{
                  position: 'absolute',
                  left: `${left}%`,
                  width: `${width}%`,
                  height: '100%',
                  background: color,
                  borderRadius: 3,
                  minWidth: 2,
                }}
              />
            </EuiToolTip>
          </div>
        </EuiFlexItem>
        <EuiFlexItem grow={false} style={{ minWidth: 80, textAlign: 'right' }}>
          <EuiText size="xs" color="subdued">{span.durationMs.toFixed(1)} ms</EuiText>
        </EuiFlexItem>
      </EuiFlexGroup>
    </div>
  );
}

export default function TraceDetailPage() {
  const { traceId = '' } = useParams<{ traceId: string }>();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'APM', href: '/app/apm' },
      { text: 'Trace', href: '/app/apm' },
      { text: traceId.slice(0, 16) + '...' },
    ]);
  }, [setBreadcrumbs, traceId]);

  const { data: trace, isLoading } = useQuery({
    queryKey: ['apm', 'trace', traceId],
    queryFn: () => getTrace(traceId),
  });

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  if (!trace || trace.spans.length === 0) {
    return (
      <EuiPageTemplate.Section>
        <EuiEmptyPrompt
          iconType="apmApp"
          title={<h2>Trace not found</h2>}
          body={<p>No spans found for trace ID: {traceId}</p>}
        />
      </EuiPageTemplate.Section>
    );
  }

  const totalMs = Math.max(...trace.spans.map((s) => s.startMs + s.durationMs));

  // Group by service
  const byService: Record<string, Span[]> = {};
  trace.spans.forEach((span) => {
    const svc = span.serviceName || 'unknown';
    if (!byService[svc]) byService[svc] = [];
    byService[svc].push(span);
  });

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Trace</h1></EuiTitle>
      <EuiText color="subdued" size="s"><code>{traceId}</code></EuiText>
      <EuiSpacer />
      {Object.entries(byService).map(([svc, spans]) => (
        <EuiPanel key={svc} paddingSize="s" style={{ marginBottom: 12 }}>
          <EuiFlexGroup gutterSize="s" alignItems="center">
            <EuiFlexItem grow={false}><EuiBadge color="primary">{svc}</EuiBadge></EuiFlexItem>
            <EuiFlexItem grow={false}><EuiText size="xs" color="subdued">{spans.length} span(s)</EuiText></EuiFlexItem>
          </EuiFlexGroup>
          <EuiSpacer size="s" />
          {spans.map((span) => (
            <WaterfallSpan key={span.id} span={span} totalMs={totalMs} offsetMs={span.startMs} />
          ))}
        </EuiPanel>
      ))}
    </EuiPageTemplate.Section>
  );
}

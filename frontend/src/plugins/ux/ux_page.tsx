import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiStat,
  EuiText,
  EuiLoadingSpinner,
  EuiBadge,
  EuiBasicTable,
} from '@elastic/eui';
import { http } from '../../services/http';
import { useChrome } from '../../services/chrome';

interface CoreWebVitals {
  lcp: number;  // Largest Contentful Paint (ms)
  fid: number;  // First Input Delay (ms)
  cls: number;  // Cumulative Layout Shift (unitless)
  fcp: number;  // First Contentful Paint (ms)
  ttfb: number; // Time to First Byte (ms)
}

interface PageViewMetric {
  url: string;
  views: number;
  avgLcp: number;
  avgFid: number;
  avgCls: number;
}

async function getCoreWebVitals(): Promise<CoreWebVitals | null> {
  try {
    const res = await http.fetch<{ hits: { hits: unknown[] }; aggregations?: Record<string, unknown> }>(
      '/internal/search/es',
      {
        method: 'POST',
        body: {
          index: 'apm-*',
          body: {
            size: 0,
            query: { bool: { filter: [{ term: { 'processor.event': 'transaction' } }] } },
            aggs: {
              lcp: { avg: { field: 'transaction.experience.lcp' } },
              fid: { avg: { field: 'transaction.experience.fid' } },
              cls: { avg: { field: 'transaction.experience.cls' } },
              fcp: { avg: { field: 'transaction.experience.fcp' } },
              ttfb: { avg: { field: 'transaction.experience.ttfb' } },
            },
          },
        },
      }
    );
    const agg = res?.aggregations as Record<string, { value: number | null }> | undefined;
    if (!agg) return null;
    return {
      lcp: (agg.lcp?.value ?? 0) / 1000,
      fid: agg.fid?.value ?? 0,
      cls: agg.cls?.value ?? 0,
      fcp: (agg.fcp?.value ?? 0) / 1000,
      ttfb: agg.ttfb?.value ?? 0,
    };
  } catch {
    return null;
  }
}

function vitalsRating(metric: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  if (metric === 'lcp') return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
  if (metric === 'fid') return value <= 100 ? 'good' : value <= 300 ? 'needs-improvement' : 'poor';
  if (metric === 'cls') return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
  if (metric === 'fcp') return value <= 1800 ? 'good' : value <= 3000 ? 'needs-improvement' : 'poor';
  return 'good';
}

const RATING_COLOR: Record<string, string> = {
  good: 'success',
  'needs-improvement': 'warning',
  poor: 'danger',
};

function VitalCard({ label, value, unit, metric }: { label: string; value: number; unit: string; metric: string }) {
  const rating = vitalsRating(metric, value);
  return (
    <EuiPanel paddingSize="m" style={{ minWidth: 180, textAlign: 'center' }}>
      <EuiText size="s" color="subdued"><strong>{label}</strong></EuiText>
      <EuiSpacer size="s" />
      <EuiTitle size="m">
        <span>{value > 0 ? `${value.toFixed(metric === 'cls' ? 3 : 0)} ${unit}` : '—'}</span>
      </EuiTitle>
      <EuiSpacer size="xs" />
      <EuiBadge color={RATING_COLOR[rating] as any}>{rating.replace('-', ' ')}</EuiBadge>
    </EuiPanel>
  );
}

export default function UXPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'User Experience' }]);
  }, [setBreadcrumbs]);

  const { data: vitals, isLoading } = useQuery({
    queryKey: ['ux', 'core-web-vitals'],
    queryFn: getCoreWebVitals,
    refetchInterval: 60000,
  });

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>User Experience — Core Web Vitals</h1></EuiTitle>
      <EuiText color="subdued">
        <p>
          Real User Monitoring (RUM) metrics from APM. Data is sourced from <code>apm-*</code> indices.{' '}
          {!vitals && !isLoading && (
            <span>No RUM data detected — values shown as zero.</span>
          )}
        </p>
      </EuiText>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : (
        <EuiFlexGroup wrap gutterSize="l">
          <EuiFlexItem style={{ minWidth: 180 }}>
            <VitalCard label="LCP" value={vitals?.lcp ?? 0} unit="ms" metric="lcp" />
          </EuiFlexItem>
          <EuiFlexItem style={{ minWidth: 180 }}>
            <VitalCard label="FID" value={vitals?.fid ?? 0} unit="ms" metric="fid" />
          </EuiFlexItem>
          <EuiFlexItem style={{ minWidth: 180 }}>
            <VitalCard label="CLS" value={vitals?.cls ?? 0} unit="" metric="cls" />
          </EuiFlexItem>
          <EuiFlexItem style={{ minWidth: 180 }}>
            <VitalCard label="FCP" value={vitals?.fcp ?? 0} unit="ms" metric="fcp" />
          </EuiFlexItem>
          <EuiFlexItem style={{ minWidth: 180 }}>
            <VitalCard label="TTFB" value={vitals?.ttfb ?? 0} unit="ms" metric="ttfb" />
          </EuiFlexItem>
        </EuiFlexGroup>
      )}
      <EuiSpacer size="xl" />
      <EuiPanel paddingSize="m">
        <EuiText size="s" color="subdued">
          <p>
            <strong>Good thresholds:</strong> LCP &le; 2500 ms &bull; FID &le; 100 ms &bull; CLS &le; 0.1 &bull; FCP &le; 1800 ms
          </p>
          <p>
            Integrate the Elastic APM RUM agent to capture real user performance data. See the{' '}
            <a href="/app/observabilityOnboarding">onboarding guide</a> for setup instructions.
          </p>
        </EuiText>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

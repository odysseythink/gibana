import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiIcon,
  EuiText,
  EuiCallOut,
  EuiBadge,
  EuiPanel,
  EuiStat,
  EuiButton,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface LogSpike {
  timestamp: string;
  logRate: number;
  baseline: number;
  factors: Array<{ field: string; value: string; count: number }>;
}

export default function LogRateAnalysisPage() {
  const { setBreadcrumbs } = useChrome();
  const [spikes, setSpikes] = useState<LogSpike[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'AIOps', href: '/app/ml/aiops' },
      { text: 'Log Rate Analysis' },
    ]);
  }, [setBreadcrumbs]);

  const runAnalysis = () => {
    setIsAnalyzing(true);
    // Simulate analysis with mock data
    setTimeout(() => {
      setSpikes([
        {
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          logRate: 4250,
          baseline: 1200,
          factors: [
            { field: 'response.status', value: '503', count: 1843 },
            { field: 'host.name', value: 'web-server-03', count: 2100 },
            { field: 'url.path', value: '/api/checkout', count: 1650 },
          ],
        },
        {
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          logRate: 3100,
          baseline: 1200,
          factors: [
            { field: 'error.type', value: 'TimeoutError', count: 920 },
            { field: 'host.name', value: 'db-server-01', count: 1100 },
          ],
        },
      ]);
      setIsAnalyzing(false);
    }, 1500);
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Log Rate Analysis</h1></EuiTitle>
          <EuiSpacer size="s" />
          <EuiText color="subdued" size="s">
            <p>Detect log rate spikes and identify contributing factors using statistical analysis.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={runAnalysis} isLoading={isAnalyzing}>
            Run Analysis
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {spikes.length === 0 && !isAnalyzing && (
        <EuiCallOut
          title="No analysis results yet"
          iconType="iInCircle"
          color="primary"
        >
          <p>Click "Run Analysis" to analyze log rate changes in your data.</p>
        </EuiCallOut>
      )}

      {spikes.map((spike, idx) => (
        <React.Fragment key={idx}>
          <EuiPanel>
            <EuiFlexGroup alignItems="center">
              <EuiFlexItem grow={false}>
                <EuiIcon type="alert" size="xl" color="danger" />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiTitle size="s"><h3>Log Rate Spike Detected</h3></EuiTitle>
                <EuiText size="s" color="subdued">
                  <p>{new Date(spike.timestamp).toLocaleString()}</p>
                </EuiText>
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiSpacer size="m" />
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiStat title={spike.logRate.toLocaleString()} description="Spike Log Rate" titleColor="danger" />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat title={spike.baseline.toLocaleString()} description="Baseline Log Rate" />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={`+${Math.round(((spike.logRate - spike.baseline) / spike.baseline) * 100)}%`}
                  description="Increase"
                  titleColor="danger"
                />
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiSpacer size="m" />
            <EuiTitle size="xs"><h4>Contributing Factors</h4></EuiTitle>
            <EuiSpacer size="s" />
            <EuiFlexGroup wrap>
              {spike.factors.map((f, fi) => (
                <EuiFlexItem key={fi} grow={false}>
                  <EuiCard
                    paddingSize="s"
                    title=""
                    description=""
                    titleSize="xs"
                    layout="horizontal"
                    icon={<EuiIcon type="arrowUp" color="danger" />}
                  >
                    <EuiText size="s">
                      <strong>{f.field}</strong>: <EuiBadge color="hollow">{f.value}</EuiBadge>
                      {' '}<EuiBadge color="danger">{f.count.toLocaleString()} logs</EuiBadge>
                    </EuiText>
                  </EuiCard>
                </EuiFlexItem>
              ))}
            </EuiFlexGroup>
          </EuiPanel>
          <EuiSpacer />
        </React.Fragment>
      ))}
    </EuiPageTemplate.Section>
  );
}

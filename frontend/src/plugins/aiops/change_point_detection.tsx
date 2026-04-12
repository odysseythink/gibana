import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiText,
  EuiCallOut,
  EuiBadge,
  EuiStat,
  EuiButton,
  EuiIcon,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface ChangePoint {
  timestamp: string;
  type: 'distribution_change' | 'step_change' | 'trend_change';
  field: string;
  p_value: number;
  before_mean: number;
  after_mean: number;
}

export default function ChangePointDetectionPage() {
  const { setBreadcrumbs } = useChrome();
  const [changePoints, setChangePoints] = useState<ChangePoint[]>([]);
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Machine Learning', href: '/app/ml' },
      { text: 'AIOps', href: '/app/ml/aiops' },
      { text: 'Change Point Detection' },
    ]);
  }, [setBreadcrumbs]);

  const runDetection = () => {
    setIsDetecting(true);
    setTimeout(() => {
      setChangePoints([
        {
          timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
          type: 'step_change',
          field: 'transaction.duration.us',
          p_value: 0.0023,
          before_mean: 45000,
          after_mean: 120000,
        },
        {
          timestamp: new Date(Date.now() - 86400000 * 7).toISOString(),
          type: 'distribution_change',
          field: 'http.response.status_code',
          p_value: 0.0001,
          before_mean: 200,
          after_mean: 503,
        },
      ]);
      setIsDetecting(false);
    }, 1500);
  };

  const typeColor = (type: ChangePoint['type']) => {
    if (type === 'step_change') return 'danger';
    if (type === 'distribution_change') return 'warning';
    return 'primary';
  };

  const typeLabel = (type: ChangePoint['type']) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Change Point Detection</h1></EuiTitle>
          <EuiSpacer size="s" />
          <EuiText color="subdued" size="s">
            <p>Automatically detect statistically significant changes in time series data.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={runDetection} isLoading={isDetecting}>
            Detect Changes
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {changePoints.length === 0 && !isDetecting && (
        <EuiCallOut
          title="No change points detected yet"
          iconType="iInCircle"
          color="primary"
        >
          <p>Click "Detect Changes" to find statistically significant changes in your time series.</p>
        </EuiCallOut>
      )}

      {changePoints.map((cp, idx) => (
        <React.Fragment key={idx}>
          <EuiPanel>
            <EuiFlexGroup alignItems="center">
              <EuiFlexItem grow={false}>
                <EuiIcon type="visLine" size="xl" color={typeColor(cp.type)} />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiFlexGroup alignItems="center" gutterSize="s">
                  <EuiFlexItem grow={false}>
                    <EuiTitle size="s"><h3>{cp.field}</h3></EuiTitle>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiBadge color={typeColor(cp.type)}>{typeLabel(cp.type)}</EuiBadge>
                  </EuiFlexItem>
                </EuiFlexGroup>
                <EuiText size="s" color="subdued">
                  <p>{new Date(cp.timestamp).toLocaleString()}</p>
                </EuiText>
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiSpacer size="m" />
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiStat
                  title={cp.before_mean.toLocaleString()}
                  description="Mean Before"
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={cp.after_mean.toLocaleString()}
                  description="Mean After"
                  titleColor={typeColor(cp.type)}
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={cp.p_value.toExponential(2)}
                  description="p-value"
                  titleColor="success"
                />
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiPanel>
          <EuiSpacer />
        </React.Fragment>
      ))}
    </EuiPageTemplate.Section>
  );
}

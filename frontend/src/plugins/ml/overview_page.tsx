import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiCard,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function MLOverviewPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Machine Learning' }]);
  }, [setBreadcrumbs]);

  const sections = [
    {
      title: 'Anomaly Detection',
      description: 'Detect anomalies in time-series data using unsupervised machine learning.',
      icon: 'machineLearningApp',
      path: '/app/ml/anomaly_detection',
    },
    {
      title: 'Data Frame Analytics',
      description: 'Run outlier detection, regression, and classification on your data.',
      icon: 'dataVisualizer',
      path: '/app/ml/data_frame_analytics',
    },
    {
      title: 'Trained Models',
      description: 'Manage and deploy trained machine learning models.',
      icon: 'layers',
      path: '/app/ml/trained_models',
    },
    {
      title: 'AIOps',
      description: 'AI-powered operations: log rate analysis and change point detection.',
      icon: 'alert',
      path: '/app/ml/aiops',
    },
    {
      title: 'Inference Endpoints',
      description: 'Manage inference API endpoints for NLP models.',
      icon: 'compute',
      path: '/app/ml/inference',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Machine Learning</h1></EuiTitle>
      <EuiSpacer />
      <EuiFlexGroup wrap>
        {sections.map((s) => (
          <EuiFlexItem key={s.title} style={{ minWidth: 280, maxWidth: 340 }}>
            <EuiCard
              icon={<EuiIcon size="xxl" type={s.icon} />}
              title={s.title}
              description={s.description}
              onClick={() => navigate(s.path)}
            />
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

// frontend/src/plugins/home/HomePage.tsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiCard,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSteps,
  EuiIcon,
  EuiText,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function HomePage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([]);
  }, [setBreadcrumbs]);

  const recentItems = JSON.parse(localStorage.getItem('gibana-recent') || '[]');
  const isFirstTime = recentItems.length === 0;

  const steps = [
    { title: 'Add data', children: <EuiText size="s">Create a data view to start exploring your data.</EuiText> },
    { title: 'Explore', children: <EuiText size="s">Open Discover to search and filter your data.</EuiText> },
    { title: 'Build', children: <EuiText size="s">Create dashboards to visualize your data.</EuiText> },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l">
        <h1>{isFirstTime ? 'Welcome to Gibana' : 'Welcome back'}</h1>
      </EuiTitle>
      <EuiSpacer size="l" />

      {isFirstTime && (
        <>
          <EuiTitle size="s">
            <h2>Get started</h2>
          </EuiTitle>
          <EuiSpacer size="m" />
          <EuiSteps steps={steps} />
          <EuiSpacer size="xl" />
        </>
      )}

      {!isFirstTime && recentItems.length > 0 && (
        <>
          <EuiTitle size="s">
            <h2>Recently viewed</h2>
          </EuiTitle>
          <EuiSpacer size="m" />
          {recentItems.slice(0, 10).map((item: any, i: number) => (
            <EuiText key={i} size="s">
              <p>
                <EuiIcon type={item.icon || 'document'} /> {item.title}
              </p>
            </EuiText>
          ))}
          <EuiSpacer size="xl" />
        </>
      )}

      <EuiTitle size="s">
        <h2>Quick links</h2>
      </EuiTitle>
      <EuiSpacer size="m" />
      <EuiFlexGroup gutterSize="l">
        <EuiFlexItem>
          <EuiCard
            icon={<EuiIcon type="indexPatternApp" size="xl" />}
            title="Add data"
            description="Create a data view"
            onClick={() => navigate('/app/management/gibana/dataViews/create')}
          />
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiCard
            icon={<EuiIcon type="managementApp" size="xl" />}
            title="Manage"
            description="Stack Management"
            onClick={() => navigate('/app/management/gibana/dataViews')}
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

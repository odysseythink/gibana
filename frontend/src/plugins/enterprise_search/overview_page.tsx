// frontend/src/plugins/enterprise_search/overview_page.tsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiIcon,
  EuiText,
  EuiBadge,
  EuiPanel,
  EuiButton,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

const PRODUCTS = [
  {
    title: 'App Search',
    icon: 'search',
    description:
      'Build powerful search experiences with a full set of tools: intuitive dashboards, robust relevance tuning, and a rich suite of APIs.',
    path: '/app/enterprise_search/app_search',
    badge: 'Available',
    badgeColor: 'success' as const,
    features: ['Analytics', 'Relevance Tuning', 'Query Suggestions', 'Curations'],
  },
  {
    title: 'Workplace Search',
    icon: 'users',
    description:
      'Unify all your content sources and give your team a unified search experience across all your enterprise content.',
    path: '/app/enterprise_search/workplace_search',
    badge: 'Available',
    badgeColor: 'success' as const,
    features: ['Unified Search', 'Content Sources', 'Permission Sync', 'Analytics'],
  },
];

export default function EnterpriseSearchOverview() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Enterprise Search' }]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l">
            <h1>Enterprise Search</h1>
          </EuiTitle>
          <EuiSpacer size="s" />
          <EuiText color="subdued">
            <p>Powerful search experiences for your customers and employees.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            iconType="plusInCircle"
            fill
            onClick={() => navigate('/app/search/getting_started')}
          >
            Get started
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiFlexGroup gutterSize="l">
        {PRODUCTS.map((product) => (
          <EuiFlexItem key={product.title}>
            <EuiCard
              icon={<EuiIcon type={product.icon} size="xl" color="primary" />}
              title={
                <EuiFlexGroup alignItems="center" gutterSize="s">
                  <EuiFlexItem grow={false}>{product.title}</EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiBadge color={product.badgeColor}>{product.badge}</EuiBadge>
                  </EuiFlexItem>
                </EuiFlexGroup>
              }
              description={product.description}
              footer={
                <EuiButton size="s" onClick={() => navigate(product.path)}>
                  Open {product.title}
                </EuiButton>
              }
            >
              <EuiPanel hasBorder={false} color="subdued" paddingSize="s">
                <EuiText size="s">
                  <ul>
                    {product.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </EuiText>
              </EuiPanel>
            </EuiCard>
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="m">
          <h2>Search Solutions</h2>
        </EuiTitle>
        <EuiSpacer size="m" />
        <EuiFlexGroup wrap>
          {[
            { label: 'Search Playground', path: '/app/search_playground', icon: 'beaker' },
            { label: 'Query Rules', path: '/app/search/query_rules', icon: 'sortable' },
            { label: 'Synonyms', path: '/app/search/synonyms', icon: 'tokenAlias' },
            { label: 'Inference Endpoints', path: '/app/search/inference', icon: 'compute' },
            { label: 'Notebooks', path: '/app/search/notebooks', icon: 'editorCodeBlock' },
          ].map((item) => (
            <EuiFlexItem key={item.label} grow={false}>
              <EuiButton
                iconType={item.icon}
                color="text"
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </EuiButton>
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

// frontend/src/plugins/search_nav/search_homepage.tsx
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
  EuiButton,
  EuiPanel,
  EuiHorizontalRule,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

const FEATURES = [
  {
    title: 'Search Playground',
    icon: 'beaker',
    description: 'Test and refine search queries interactively.',
    path: '/app/search_playground',
    color: 'primary',
  },
  {
    title: 'Query Rules',
    icon: 'sortable',
    description: 'Pin or exclude documents for specific search queries.',
    path: '/app/search/query_rules',
    color: 'success',
  },
  {
    title: 'Synonyms',
    icon: 'tokenAlias',
    description: 'Expand queries with synonyms to improve recall.',
    path: '/app/search/synonyms',
    color: 'warning',
  },
  {
    title: 'Inference Endpoints',
    icon: 'compute',
    description: 'Manage ML models for semantic search and embeddings.',
    path: '/app/search/inference',
    color: 'accent',
  },
  {
    title: 'Notebooks',
    icon: 'editorCodeBlock',
    description: 'Document and run ES queries in interactive notebooks.',
    path: '/app/search/notebooks',
    color: 'default',
  },
  {
    title: 'Enterprise Search',
    icon: 'logoEnterpriseSearch',
    description: 'App Search and Workplace Search products.',
    path: '/app/enterprise_search',
    color: 'default',
  },
] as const;

export default function SearchHomepage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l">
            <h1>Search</h1>
          </EuiTitle>
          <EuiText color="subdued">
            <p>Build powerful search experiences powered by Elasticsearch.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            fill
            iconType="list"
            onClick={() => navigate('/app/search/getting_started')}
          >
            Getting started guide
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiTitle size="s"><h2>Search tools</h2></EuiTitle>
      <EuiSpacer size="m" />

      <EuiFlexGroup wrap gutterSize="l">
        {FEATURES.map((feature) => (
          <EuiFlexItem key={feature.title} style={{ minWidth: 280, maxWidth: 340 }}>
            <EuiCard
              icon={<EuiIcon type={feature.icon} size="xl" />}
              title={feature.title}
              description={feature.description}
              onClick={() => navigate(feature.path)}
              betaBadgeProps={undefined}
            />
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiTitle size="s"><h3>Quick Links</h3></EuiTitle>
        <EuiHorizontalRule margin="s" />
        <EuiFlexGroup wrap gutterSize="s">
          {[
            { label: 'Discover', path: '/app/discover' },
            { label: 'Dev Tools', path: '/app/dev_tools' },
            { label: 'Index Management', path: '/app/management/index_management' },
            { label: 'Ingest Pipelines', path: '/app/management/ingest' },
          ].map((link) => (
            <EuiFlexItem key={link.label} grow={false}>
              <EuiButton size="s" color="text" onClick={() => navigate(link.path)}>
                {link.label}
              </EuiButton>
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}

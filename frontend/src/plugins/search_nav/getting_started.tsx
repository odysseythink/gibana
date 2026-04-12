// frontend/src/plugins/search_nav/getting_started.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiText,
  EuiButton,
  EuiSteps,
  EuiCode,
  EuiCallOut,
  EuiBadge,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

const STEPS = [
  {
    title: 'Create an index',
    status: 'complete' as const,
    children: (
      <EuiText size="s">
        <p>Create an Elasticsearch index to store your data.</p>
        <EuiCode language="json">
          {`PUT my-search-index
{
  "mappings": {
    "properties": {
      "title":   { "type": "text" },
      "content": { "type": "text" },
      "embedding": {
        "type": "semantic_text",
        "inference_id": ".elser-2"
      }
    }
  }
}`}
        </EuiCode>
      </EuiText>
    ),
  },
  {
    title: 'Configure an inference endpoint',
    status: 'incomplete' as const,
    children: (
      <EuiText size="s">
        <p>
          Set up a machine learning model to power semantic and vector search. Go to{' '}
          <strong>Inference Endpoints</strong> to configure ELSER or another model.
        </p>
      </EuiText>
    ),
  },
  {
    title: 'Index your documents',
    status: 'incomplete' as const,
    children: (
      <EuiText size="s">
        <p>Use the Bulk API or an ingest pipeline to add documents to your index.</p>
        <EuiCode language="json">
          {`POST my-search-index/_doc
{
  "title": "Getting started with Elasticsearch",
  "content": "Elasticsearch is a distributed search engine..."
}`}
        </EuiCode>
      </EuiText>
    ),
  },
  {
    title: 'Test in the Playground',
    status: 'incomplete' as const,
    children: (
      <EuiText size="s">
        <p>
          Use the Search Playground to run keyword, semantic, and hybrid queries against your
          index without writing any code.
        </p>
      </EuiText>
    ),
  },
  {
    title: 'Tune relevance with Query Rules',
    status: 'incomplete' as const,
    children: (
      <EuiText size="s">
        <p>
          Pin important documents to the top for specific queries using Query Rules.
          Exclude irrelevant results with exclusion rules.
        </p>
      </EuiText>
    ),
  },
];

export default function GettingStarted() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Search', onClick: () => navigate('/app/search') },
      { text: 'Getting Started' },
    ]);
  }, [setBreadcrumbs, navigate]);

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l">
            <h1>Getting Started with Search</h1>
          </EuiTitle>
          <EuiText color="subdued">
            <p>Follow these steps to set up a search experience powered by Elasticsearch.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiBadge color="accent">Setup guide</EuiBadge>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xl" />

      <EuiFlexGroup>
        <EuiFlexItem grow={3}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiSteps steps={STEPS} />
          </EuiPanel>
        </EuiFlexItem>

        <EuiFlexItem grow={1}>
          <EuiPanel hasBorder paddingSize="l">
            <EuiTitle size="s"><h3>Next steps</h3></EuiTitle>
            <EuiSpacer size="m" />
            <EuiFlexGroup direction="column" gutterSize="s">
              {[
                { label: 'Open Playground', path: '/app/search_playground', icon: 'beaker' },
                { label: 'Manage Inference', path: '/app/search/inference', icon: 'compute' },
                { label: 'Create Query Rules', path: '/app/search/query_rules', icon: 'sortable' },
                { label: 'Manage Synonyms', path: '/app/search/synonyms', icon: 'tokenAlias' },
                { label: 'Open Dev Tools', path: '/app/dev_tools', icon: 'devToolsApp' },
              ].map((item) => (
                <EuiFlexItem key={item.label}>
                  <EuiButton
                    iconType={item.icon}
                    color="text"
                    size="s"
                    fullWidth
                    onClick={() => navigate(item.path)}
                  >
                    {item.label}
                  </EuiButton>
                </EuiFlexItem>
              ))}
            </EuiFlexGroup>
          </EuiPanel>

          <EuiSpacer size="m" />

          <EuiCallOut title="Tip" color="primary" iconType="iInCircle" size="s">
            <p>
              Use the <strong>Search Playground</strong> to iterate on your query logic before
              building your application.
            </p>
          </EuiCallOut>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}

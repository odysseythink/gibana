import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiText,
  EuiToolTip,
} from '@elastic/eui';
import { getFlamegraph, FrameNode } from './service';
import { useChrome } from '../../services/chrome';

const PALETTE = ['#6092C0', '#D36086', '#54B399', '#DA8B45', '#AA6556', '#E7664C', '#B9A888'];

function FlameNode({
  node,
  totalCount,
  depth = 0,
}: {
  node: FrameNode;
  totalCount: number;
  depth?: number;
}) {
  const widthPct = totalCount > 0 ? (node.totalCount / totalCount) * 100 : 100;
  const color = PALETTE[depth % PALETTE.length];

  if (widthPct < 0.2) return null;

  return (
    <div style={{ width: `${widthPct}%`, minWidth: 2, display: 'inline-block', verticalAlign: 'top' }}>
      <EuiToolTip content={`${node.name} — ${node.totalCount} samples (${widthPct.toFixed(1)}%)`}>
        <div
          style={{
            background: color,
            border: '1px solid rgba(0,0,0,0.1)',
            height: 20,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
            fontSize: 11,
            paddingLeft: 4,
            cursor: 'pointer',
            color: '#fff',
          }}
        >
          {node.name}
        </div>
      </EuiToolTip>
      {node.children.length > 0 && (
        <div style={{ display: 'flex' }}>
          {node.children.map((child) => (
            <FlameNode key={child.id} node={child} totalCount={node.totalCount} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

// Demo flamegraph for when no profiling data is present in ES.
const DEMO_FLAMEGRAPH: FrameNode = {
  id: 'root',
  name: 'root',
  selfCount: 0,
  totalCount: 1000,
  children: [
    {
      id: 'main',
      name: 'main()',
      selfCount: 10,
      totalCount: 800,
      children: [
        {
          id: 'handleRequest',
          name: 'handleRequest()',
          selfCount: 50,
          totalCount: 600,
          children: [
            { id: 'dbQuery', name: 'db.Query()', selfCount: 400, totalCount: 400, children: [] },
            { id: 'marshal', name: 'json.Marshal()', selfCount: 150, totalCount: 150, children: [] },
          ],
        },
        { id: 'background', name: 'backgroundWorker()', selfCount: 190, totalCount: 190, children: [] },
      ],
    },
    {
      id: 'runtime',
      name: '[runtime]',
      selfCount: 200,
      totalCount: 200,
      children: [],
    },
  ],
};

export default function FlamegraphPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Profiling', href: '/app/profiling' }, { text: 'Flamegraph' }]);
  }, [setBreadcrumbs]);

  const { data: flamegraph, isLoading } = useQuery({
    queryKey: ['profiling', 'flamegraph'],
    queryFn: getFlamegraph,
  });

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  const displayGraph = flamegraph ?? { totalCount: DEMO_FLAMEGRAPH.totalCount, root: DEMO_FLAMEGRAPH };
  const isDemo = !flamegraph;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Profiling — Flamegraph</h1></EuiTitle>
      {isDemo && (
        <EuiText color="warning" size="s">
          <p>No profiling data found in <code>profiling-*</code> indices. Showing demo flamegraph.</p>
        </EuiText>
      )}
      <EuiSpacer />
      <div style={{ overflowX: 'auto', fontFamily: 'monospace' }}>
        <FlameNode node={displayGraph.root} totalCount={displayGraph.totalCount} />
      </div>
    </EuiPageTemplate.Section>
  );
}

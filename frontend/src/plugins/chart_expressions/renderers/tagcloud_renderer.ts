import React from 'react';
import ReactDOM from 'react-dom/client';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface TagCloudConfig {
  data: Datatable;
  tagField?: string;
  weightField?: string;
  minFontSize?: number;
  maxFontSize?: number;
}

interface TagEntry {
  tag: string;
  weight: number;
}

function TagCloud({ config }: { config: TagCloudConfig }) {
  const { data, tagField, weightField, minFontSize = 12, maxFontSize = 48 } = config;

  const tagCol = tagField ?? data.columns[0]?.id ?? '';
  const weightCol = weightField ?? data.columns[1]?.id ?? '';

  const entries: TagEntry[] = data.rows.map((row) => ({
    tag: String(row[tagCol] ?? ''),
    weight: Number(row[weightCol]) || 1,
  }));

  const maxWeight = Math.max(...entries.map((e) => e.weight), 1);
  const minWeight = Math.min(...entries.map((e) => e.weight), 0);
  const range = maxWeight - minWeight || 1;

  const colors = ['#006BB4', '#017D73', '#F5A700', '#BD271E', '#6B4FA0'];

  return React.createElement(
    'div',
    {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        padding: '16px',
        alignItems: 'center',
        justifyContent: 'center',
      },
    },
    ...entries.map((entry, i) => {
      const ratio = (entry.weight - minWeight) / range;
      const fontSize = minFontSize + ratio * (maxFontSize - minFontSize);
      const color = colors[i % colors.length];
      return React.createElement(
        'span',
        {
          key: `${entry.tag}-${i}`,
          style: { fontSize: `${fontSize}px`, color, cursor: 'default' },
          title: `${entry.tag}: ${entry.weight}`,
        },
        entry.tag,
      );
    }),
  );
}

export const tagcloudRenderer: ExpressionRendererDef = {
  name: 'lens_tagcloud',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(TagCloud, { config: config as TagCloudConfig }));
    handlers.done();
  },
};

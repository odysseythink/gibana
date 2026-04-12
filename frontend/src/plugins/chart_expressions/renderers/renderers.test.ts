import { describe, it, expect } from 'vitest';
import { xyChartRenderer } from './xy_chart_renderer';
import { pieChartRenderer } from './pie_chart_renderer';
import { metricRenderer } from './metric_renderer';
import { datatableRenderer } from './datatable_renderer';
import { gaugeRenderer } from './gauge_renderer';
import { heatmapRenderer } from './heatmap_renderer';
import { tagcloudRenderer } from './tagcloud_renderer';
import { lensXyFunction } from '../functions/lens_xy';
import type { Datatable } from '../../expressions/types';

const allRenderers = [
  xyChartRenderer,
  pieChartRenderer,
  metricRenderer,
  datatableRenderer,
  gaugeRenderer,
  heatmapRenderer,
  tagcloudRenderer,
];

const sampleDatatable: Datatable = {
  type: 'datatable',
  columns: [
    { id: 'category', name: 'Category', meta: { type: 'string' } },
    { id: 'value', name: 'Value', meta: { type: 'number' } },
  ],
  rows: [
    { category: 'A', value: 10 },
    { category: 'B', value: 20 },
  ],
};

describe('chart expression renderers', () => {
  it('XY renderer has a callable render function', () => {
    expect(typeof xyChartRenderer.render).toBe('function');
    expect(xyChartRenderer.name).toBe('lens_xy_chart');
  });

  it('lens_xy function returns render type', async () => {
    const result = await lensXyFunction.fn(sampleDatatable, { seriesType: 'bar' });
    expect(result.type).toBe('render');
    expect(result.as).toBe('lens_xy_chart');
    expect((result.value as { data: Datatable }).data).toBe(sampleDatatable);
  });

  it('all 7 renderers have unique names', () => {
    const names = allRenderers.map((r) => r.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(7);
    expect(names).toContain('lens_xy_chart');
    expect(names).toContain('lens_pie_chart');
    expect(names).toContain('lens_metric');
    expect(names).toContain('lens_datatable');
    expect(names).toContain('lens_gauge');
    expect(names).toContain('lens_heatmap');
    expect(names).toContain('lens_tagcloud');
  });
});

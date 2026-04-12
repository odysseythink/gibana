import type { DrilldownContext } from './types';

/**
 * Replaces template variables in a URL template string.
 * Supported variables:
 *   {{event.value}}       - the clicked value
 *   {{event.key}}         - alias for value
 *   {{time.from}}         - time range start
 *   {{time.to}}           - time range end
 *   {{context.filters}}   - JSON-serialized filters
 */
export function buildUrl(template: string, context: DrilldownContext): string {
  let url = template;

  url = url.replace(/\{\{event\.value\}\}/g, encodeURIComponent(String(context.value ?? '')));
  url = url.replace(/\{\{event\.key\}\}/g, encodeURIComponent(String(context.value ?? '')));

  if (context.timeRange) {
    url = url.replace(/\{\{time\.from\}\}/g, encodeURIComponent(context.timeRange.from));
    url = url.replace(/\{\{time\.to\}\}/g, encodeURIComponent(context.timeRange.to));
  }

  if (context.filters) {
    url = url.replace(
      /\{\{context\.filters\}\}/g,
      encodeURIComponent(JSON.stringify(context.filters))
    );
  }

  // Range support
  if (context.range) {
    url = url.replace(
      /\{\{event\.range\.from\}\}/g,
      encodeURIComponent(String(context.range.from ?? ''))
    );
    url = url.replace(
      /\{\{event\.range\.to\}\}/g,
      encodeURIComponent(String(context.range.to ?? ''))
    );
  }

  return url;
}

export function executeUrlDrilldown(
  urlTemplate: string,
  openInNewTab: boolean,
  context: DrilldownContext
): void {
  const url = buildUrl(urlTemplate, context);
  if (openInNewTab) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    window.location.href = url;
  }
}

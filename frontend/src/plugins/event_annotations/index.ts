import type { PluginDefinition } from '../../core/plugin-types';

export { AnnotationLayer, StandaloneAnnotationLayer } from './annotation_layer';
export type { EventAnnotation, EventAnnotationGroup } from './types';

export const eventAnnotationsPlugin: PluginDefinition = {
  id: 'event_annotations',
  title: 'Event Annotations',
  dependencies: [],
  setup() {
    return {};
  },
  start() {
    return {};
  },
};

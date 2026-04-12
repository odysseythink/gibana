import type { PluginDefinition } from '../../core/plugin-types';
import { UiActionsService } from './service';
import {
  CONTEXT_MENU_TRIGGER,
  PANEL_BADGE_TRIGGER,
  PANEL_NOTIFICATION_TRIGGER,
  SELECT_RANGE_TRIGGER,
  VALUE_CLICK_TRIGGER,
  MULTI_VALUE_CLICK_TRIGGER,
  CELL_VALUE_TRIGGER,
} from './triggers';

export type { Trigger, Action } from './types';
export { UiActionsService } from './service';
export * from './triggers';

export const uiActionsService = new UiActionsService();

export const uiActionsPlugin: PluginDefinition = {
  id: 'ui_actions',
  title: 'UI Actions',
  dependencies: [],
  setup: () => {
    // Register built-in triggers
    uiActionsService.registerTrigger({ id: CONTEXT_MENU_TRIGGER, title: 'Context Menu' });
    uiActionsService.registerTrigger({ id: PANEL_BADGE_TRIGGER, title: 'Panel Badge' });
    uiActionsService.registerTrigger({ id: PANEL_NOTIFICATION_TRIGGER, title: 'Panel Notification' });
    uiActionsService.registerTrigger({ id: SELECT_RANGE_TRIGGER, title: 'Select Range' });
    uiActionsService.registerTrigger({ id: VALUE_CLICK_TRIGGER, title: 'Value Click' });
    uiActionsService.registerTrigger({ id: MULTI_VALUE_CLICK_TRIGGER, title: 'Multi Value Click' });
    uiActionsService.registerTrigger({ id: CELL_VALUE_TRIGGER, title: 'Cell Value' });
    return { service: uiActionsService };
  },
  start: () => ({ service: uiActionsService }),
};

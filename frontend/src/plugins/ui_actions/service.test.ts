import { describe, it, expect, vi } from 'vitest';
import { UiActionsService } from './service';
import type { Action } from './types';

type TestContext = { value: string };

function makeAction(id: string, compatible: boolean, order?: number): Action<TestContext> {
  return {
    id,
    type: 'test',
    order,
    getDisplayName: () => id,
    isCompatible: vi.fn().mockResolvedValue(compatible),
    execute: vi.fn().mockResolvedValue(undefined),
  };
}

describe('UiActionsService', () => {
  it('registers triggers and actions, gets compatible actions', async () => {
    const service = new UiActionsService();
    service.registerTrigger({ id: 'MY_TRIGGER' });
    const action = makeAction('my_action', true, 1);
    service.registerAction(action);
    service.attachAction('MY_TRIGGER', 'my_action');

    const context: TestContext = { value: 'test' };
    const actions = await service.getTriggerCompatibleActions('MY_TRIGGER', context);

    expect(actions).toHaveLength(1);
    expect(actions[0].id).toBe('my_action');
    expect(action.isCompatible).toHaveBeenCalledWith(context);
  });

  it('filters incompatible actions', async () => {
    const service = new UiActionsService();
    service.registerTrigger({ id: 'MY_TRIGGER' });

    const compatibleAction = makeAction('compatible', true, 1);
    const incompatibleAction = makeAction('incompatible', false, 2);

    service.registerAction(compatibleAction);
    service.registerAction(incompatibleAction);
    service.attachAction('MY_TRIGGER', 'compatible');
    service.attachAction('MY_TRIGGER', 'incompatible');

    const context: TestContext = { value: 'test' };
    const actions = await service.getTriggerCompatibleActions('MY_TRIGGER', context);

    expect(actions).toHaveLength(1);
    expect(actions[0].id).toBe('compatible');
  });

  it('throws on duplicate trigger', () => {
    const service = new UiActionsService();
    service.registerTrigger({ id: 'MY_TRIGGER' });

    expect(() => service.registerTrigger({ id: 'MY_TRIGGER' })).toThrow(
      'Trigger "MY_TRIGGER" is already registered'
    );
  });
});

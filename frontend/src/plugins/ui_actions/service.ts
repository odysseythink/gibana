import type { Trigger, Action } from './types';

export class UiActionsService {
  private triggers = new Map<string, Trigger>();
  private actions = new Map<string, Action>();
  private triggerToActions = new Map<string, Set<string>>();

  registerTrigger(trigger: Trigger): void {
    if (this.triggers.has(trigger.id)) {
      throw new Error(`Trigger "${trigger.id}" is already registered`);
    }
    this.triggers.set(trigger.id, trigger);
    this.triggerToActions.set(trigger.id, new Set());
  }

  registerAction(action: Action): void {
    if (this.actions.has(action.id)) {
      throw new Error(`Action "${action.id}" is already registered`);
    }
    this.actions.set(action.id, action);
  }

  attachAction(triggerId: string, actionId: string): void {
    if (!this.triggerToActions.has(triggerId)) {
      this.triggerToActions.set(triggerId, new Set());
    }
    this.triggerToActions.get(triggerId)!.add(actionId);
  }

  async getTriggerCompatibleActions<C extends object>(
    triggerId: string,
    context: C
  ): Promise<Action<C>[]> {
    const actionIds = this.triggerToActions.get(triggerId) ?? new Set<string>();
    const candidates: Action<C>[] = [];

    for (const actionId of actionIds) {
      const action = this.actions.get(actionId) as Action<C> | undefined;
      if (action) {
        candidates.push(action);
      }
    }

    const compatibilityResults = await Promise.all(
      candidates.map((action) => action.isCompatible(context))
    );

    const compatible = candidates.filter((_, i) => compatibilityResults[i]);

    return compatible.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
  }

  async executeTriggerActions<C extends object>(triggerId: string, context: C): Promise<void> {
    const actions = await this.getTriggerCompatibleActions(triggerId, context);
    await Promise.all(actions.map((action) => action.execute(context)));
  }
}

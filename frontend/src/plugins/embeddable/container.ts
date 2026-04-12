import type { ComponentType } from 'react';
import type { EmbeddableApi, PanelState, SerializedPanelState } from './types';
import { EmbeddableFactoryRegistry } from './registry';

export interface ContainerChild {
  api: EmbeddableApi;
  Component: ComponentType<object>;
}

export class EmbeddableContainer {
  private children = new Map<string, ContainerChild>();

  constructor(private registry: EmbeddableFactoryRegistry) {}

  async addPanel(panel: PanelState): Promise<ContainerChild> {
    const factory = await this.registry.get(panel.type);
    const { api, Component } = await factory.buildEmbeddable({
      initialState: panel.serializedState,
      uuid: panel.uuid,
    });
    const child: ContainerChild = { api, Component };
    this.children.set(panel.uuid, child);
    return child;
  }

  removePanel(uuid: string): void {
    this.children.delete(uuid);
  }

  getChild(uuid: string): ContainerChild | undefined {
    return this.children.get(uuid);
  }

  getChildren(): Map<string, ContainerChild> {
    return new Map(this.children);
  }

  serializeState(): Record<string, SerializedPanelState> {
    const result: Record<string, SerializedPanelState> = {};
    for (const [uuid, child] of this.children) {
      result[uuid] = child.api.serializeState();
    }
    return result;
  }
}

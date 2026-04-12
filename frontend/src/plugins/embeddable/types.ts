import type { ComponentType } from 'react';

export interface SavedObjectReference {
  type: string;
  id: string;
  name: string;
}

export interface SerializedPanelState<T extends object = object> {
  rawState: T;
  references?: SavedObjectReference[];
}

export interface EmbeddableApi<State extends object = object> {
  uuid: string;
  type: string;
  serializeState: () => SerializedPanelState<State>;
  title$?: { getValue: () => string };
  dataLoading$?: { getValue: () => boolean };
  blockingError$?: { getValue: () => Error | undefined };
  parentApi?: unknown;
}

export interface BuildEmbeddableProps<State extends object = object> {
  initialState: SerializedPanelState<State>;
  uuid: string;
  parentApi?: unknown;
}

export interface EmbeddableFactory<
  State extends object = object,
  Api extends EmbeddableApi<State> = EmbeddableApi<State>,
> {
  type: string;
  buildEmbeddable: (props: BuildEmbeddableProps<State>) => Promise<{
    api: Api;
    Component: ComponentType<object>;
  }>;
}

export interface PanelState {
  type: string;
  uuid: string;
  serializedState: SerializedPanelState;
  grid?: { x: number; y: number; w: number; h: number };
}

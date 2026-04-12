// frontend/src/plugins/actions/types.ts

export interface ActionType {
  id: string;
  name: string;
}

export interface Connector {
  id: string;
  name: string;
  actionTypeId: string;
  config?: Record<string, unknown>;
  isMissingSecrets?: boolean;
}

export interface ExecuteResult {
  actionId: string;
  status: 'ok' | 'error';
  data?: Record<string, unknown>;
  message?: string;
}

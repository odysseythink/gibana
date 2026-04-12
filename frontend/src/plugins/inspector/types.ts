// frontend/src/plugins/inspector/types.ts
import type { ComponentType } from 'react';

export enum RequestStatus {
  PENDING = 'pending',
  OK = 'ok',
  ERROR = 'error',
}

export interface RequestInfo {
  id: string;
  name: string;
  json?: Record<string, unknown>;       // request body sent to ES
  response?: Record<string, unknown>;    // ES response
  startTime: number;                     // Date.now() when started
  time?: number;                         // duration in ms
  status: RequestStatus;
  error?: string;
  stats?: Record<string, { label: string; value: string | number; description?: string }>;
}

export interface RequestHandle {
  json(body: Record<string, unknown>): RequestHandle;
  stats(stats: RequestInfo['stats']): RequestHandle;
  ok(response: Record<string, unknown>): void;
  error(message: string): void;
}

export interface InspectorViewDef {
  title: string;
  icon?: string;
  order?: number;
  shouldShow?: (requests: RequestInfo[]) => boolean;
  component: ComponentType<InspectorViewProps>;
}

export interface InspectorViewProps {
  requests: RequestInfo[];
}

import type { ComponentType, LazyExoticComponent } from 'react';
import type { HttpClient } from '../services/http';
import type { ToastService } from '../services/notifications';
import type { ChromeState } from '../services/chrome';
import type { SpaceContextValue } from '../services/spaces';

export interface CoreSetup {
  http: HttpClient;
}

export interface CoreStart {
  http: HttpClient;
  notifications: ToastService;
  chrome: ChromeState;
  spaces: SpaceContextValue;
  plugins: Record<string, unknown>;
}

export interface PluginRoute {
  path: string;
  component: LazyExoticComponent<ComponentType<unknown>> | ComponentType<unknown>;
  chromeless?: boolean;
}

export interface PluginNavItem {
  id: string;
  label: string;
  path: string;
  group: 'analytics' | 'management';
  icon?: string;
  order?: number;
}

export interface PluginDefinition<TSetup = unknown, TStart = unknown> {
  id: string;
  title: string;
  dependencies: string[];
  routes?: PluginRoute[];
  navItems?: PluginNavItem[];
  setup(core: CoreSetup): TSetup;
  start(core: CoreStart): TStart;
}

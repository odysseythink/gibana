export interface Plugin {
  id: string;
  title: string;
  icon: string;
  navGroup: 'analytics' | 'management' | 'observability' | 'security';
  routes: PluginRoute[];
}

export interface PluginRoute {
  path: string;
  element: React.LazyExoticComponent<React.ComponentType>;
}

export interface CoreServices {
  http: HttpService;
  notifications: NotificationsService;
  chrome: ChromeService;
}

export interface HttpService {
  fetch<T>(path: string, options?: RequestInit & { body?: any }): Promise<T>;
}

export interface NotificationsService {
  toasts: {
    addSuccess(msg: string): void;
    addError(error: Error, options?: { title?: string }): void;
    addWarning(msg: string): void;
  };
}

export interface ChromeService {
  setBreadcrumbs(crumbs: Array<{ text: string; href?: string }>): void;
}

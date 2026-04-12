import type {
  CoreSetup,
  CoreStart,
  PluginDefinition,
  PluginNavItem,
  PluginRoute,
} from './plugin-types';

export class PluginRegistry {
  private plugins = new Map<string, PluginDefinition<unknown, unknown>>();
  private setupContracts = new Map<string, unknown>();
  private startContracts = new Map<string, unknown>();
  private setupOrder: string[] = [];
  private routes: PluginRoute[] = [];
  private navItems: PluginNavItem[] = [];

  register(plugin: PluginDefinition<unknown, unknown>): void {
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin "${plugin.id}" is already registered`);
    }
    this.plugins.set(plugin.id, plugin);
  }

  setup(core: CoreSetup): void {
    this.setupOrder = this.resolve();
    this.routes = [];
    this.navItems = [];

    for (const id of this.setupOrder) {
      const plugin = this.plugins.get(id)!;
      const contract = plugin.setup(core);
      this.setupContracts.set(id, contract);

      if (plugin.routes) {
        this.routes.push(...plugin.routes);
      }
      if (plugin.navItems) {
        this.navItems.push(...plugin.navItems);
      }
    }
  }

  start(core: CoreStart): void {
    const pluginsMap: Record<string, unknown> = {};
    for (const [id, contract] of this.setupContracts) {
      pluginsMap[id] = contract;
    }

    const coreWithPlugins: CoreStart = { ...core, plugins: pluginsMap };

    for (const id of this.setupOrder) {
      const plugin = this.plugins.get(id)!;
      const contract = plugin.start(coreWithPlugins);
      this.startContracts.set(id, contract);
    }
  }

  getRoutes(): PluginRoute[] {
    return [...this.routes];
  }

  getNavItems(): PluginNavItem[] {
    return [...this.navItems].sort((a, b) => {
      const aOrder = a.order ?? Number.MAX_SAFE_INTEGER;
      const bOrder = b.order ?? Number.MAX_SAFE_INTEGER;
      return aOrder - bOrder;
    });
  }

  getSetupOrder(): string[] {
    return [...this.setupOrder];
  }

  getSetupContract(id: string): unknown {
    return this.setupContracts.get(id);
  }

  getStartContract(id: string): unknown {
    return this.startContracts.get(id);
  }

  private resolve(): string[] {
    // Validate all dependencies exist
    for (const [id, plugin] of this.plugins) {
      for (const dep of plugin.dependencies) {
        if (!this.plugins.has(dep)) {
          throw new Error(
            `Plugin "${id}" depends on "${dep}", which is not registered`
          );
        }
      }
    }

    // Topological sort (Kahn's algorithm)
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>(); // dep -> dependents

    for (const id of this.plugins.keys()) {
      inDegree.set(id, 0);
      adjacency.set(id, []);
    }

    for (const [id, plugin] of this.plugins) {
      for (const dep of plugin.dependencies) {
        // dep must come before id, so dep -> id edge
        adjacency.get(dep)!.push(id);
        inDegree.set(id, (inDegree.get(id) ?? 0) + 1);
      }
    }

    const queue: string[] = [];
    for (const [id, degree] of inDegree) {
      if (degree === 0) {
        queue.push(id);
      }
    }
    // Sort for deterministic order
    queue.sort();

    const order: string[] = [];
    while (queue.length > 0) {
      queue.sort();
      const id = queue.shift()!;
      order.push(id);

      for (const dependent of adjacency.get(id) ?? []) {
        const newDegree = (inDegree.get(dependent) ?? 0) - 1;
        inDegree.set(dependent, newDegree);
        if (newDegree === 0) {
          queue.push(dependent);
        }
      }
    }

    if (order.length !== this.plugins.size) {
      throw new Error('Cycle detected in plugin dependencies');
    }

    return order;
  }
}

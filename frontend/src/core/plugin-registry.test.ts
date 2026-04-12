import { describe, it, expect, vi } from 'vitest';
import { PluginRegistry } from './plugin-registry';
import type { PluginDefinition, CoreSetup, CoreStart } from './plugin-types';

function makePlugin(
  id: string,
  dependencies: string[] = [],
  overrides: Partial<PluginDefinition> = {}
): PluginDefinition {
  return {
    id,
    title: id,
    dependencies,
    setup: vi.fn().mockReturnValue({ [id]: 'setup' }),
    start: vi.fn().mockReturnValue({ [id]: 'start' }),
    ...overrides,
  };
}

const mockCore: CoreSetup = {
  http: {} as any,
};

const mockCoreStart: CoreStart = {
  http: {} as any,
  notifications: {} as any,
  chrome: {} as any,
  spaces: {} as any,
  plugins: {},
};

describe('PluginRegistry', () => {
  describe('register', () => {
    it('throws on duplicate plugin id', () => {
      const registry = new PluginRegistry();
      registry.register(makePlugin('foo'));
      expect(() => registry.register(makePlugin('foo'))).toThrow(
        'Plugin "foo" is already registered'
      );
    });
  });

  describe('resolve (topological sort)', () => {
    it('resolves dependencies topologically', () => {
      const registry = new PluginRegistry();
      // c depends on b, b depends on a — expect order: a, b, c
      registry.register(makePlugin('c', ['b']));
      registry.register(makePlugin('b', ['a']));
      registry.register(makePlugin('a', []));

      registry.setup(mockCore);
      const order = registry.getSetupOrder();
      expect(order.indexOf('a')).toBeLessThan(order.indexOf('b'));
      expect(order.indexOf('b')).toBeLessThan(order.indexOf('c'));
    });

    it('handles independent plugins (no deps)', () => {
      const registry = new PluginRegistry();
      registry.register(makePlugin('x'));
      registry.register(makePlugin('y'));
      registry.register(makePlugin('z'));

      registry.setup(mockCore);
      const order = registry.getSetupOrder();
      expect(order).toHaveLength(3);
      expect(order).toContain('x');
      expect(order).toContain('y');
      expect(order).toContain('z');
    });

    it('detects cycles and throws', () => {
      const registry = new PluginRegistry();
      registry.register(makePlugin('a', ['b']));
      registry.register(makePlugin('b', ['a']));

      expect(() => registry.setup(mockCore)).toThrow(
        'Cycle detected in plugin dependencies'
      );
    });

    it('detects missing dependencies and throws', () => {
      const registry = new PluginRegistry();
      registry.register(makePlugin('a', ['nonexistent']));

      expect(() => registry.setup(mockCore)).toThrow(
        'Plugin "a" depends on "nonexistent", which is not registered'
      );
    });
  });

  describe('routes', () => {
    it('collects routes from plugins', () => {
      const registry = new PluginRegistry();
      const ComponentA = () => null;
      const ComponentB = () => null;

      registry.register(
        makePlugin('a', [], {
          routes: [{ path: '/a', component: ComponentA as any }],
        })
      );
      registry.register(
        makePlugin('b', [], {
          routes: [
            { path: '/b1', component: ComponentB as any },
            { path: '/b2', component: ComponentB as any, chromeless: true },
          ],
        })
      );

      registry.setup(mockCore);
      const routes = registry.getRoutes();
      expect(routes).toHaveLength(3);
      expect(routes.map((r) => r.path)).toEqual(['/a', '/b1', '/b2']);
      expect(routes[2].chromeless).toBe(true);
    });

    it('returns empty array when no routes registered', () => {
      const registry = new PluginRegistry();
      registry.register(makePlugin('a'));
      registry.setup(mockCore);
      expect(registry.getRoutes()).toEqual([]);
    });
  });

  describe('nav items', () => {
    it('collects nav items from plugins sorted by order', () => {
      const registry = new PluginRegistry();

      registry.register(
        makePlugin('b', [], {
          navItems: [{ id: 'b-nav', label: 'B', path: '/b', group: 'analytics', order: 20 }],
        })
      );
      registry.register(
        makePlugin('a', [], {
          navItems: [{ id: 'a-nav', label: 'A', path: '/a', group: 'analytics', order: 10 }],
        })
      );
      registry.register(
        makePlugin('c', [], {
          navItems: [{ id: 'c-nav', label: 'C', path: '/c', group: 'management', order: 5 }],
        })
      );

      registry.setup(mockCore);
      const items = registry.getNavItems();
      expect(items.map((i) => i.id)).toEqual(['c-nav', 'a-nav', 'b-nav']);
    });

    it('puts items without order last', () => {
      const registry = new PluginRegistry();
      registry.register(
        makePlugin('a', [], {
          navItems: [
            { id: 'a-ordered', label: 'A', path: '/a', group: 'analytics', order: 1 },
            { id: 'a-unordered', label: 'A2', path: '/a2', group: 'analytics' },
          ],
        })
      );

      registry.setup(mockCore);
      const items = registry.getNavItems();
      expect(items[0].id).toBe('a-ordered');
      expect(items[1].id).toBe('a-unordered');
    });
  });

  describe('setup and start contracts', () => {
    it('stores setup and start contracts by plugin id', () => {
      const registry = new PluginRegistry();
      const setupResult = { foo: 'bar' };
      const startResult = { baz: 'qux' };
      const plugin = makePlugin('myplugin');
      (plugin.setup as ReturnType<typeof vi.fn>).mockReturnValue(setupResult);
      (plugin.start as ReturnType<typeof vi.fn>).mockReturnValue(startResult);

      registry.register(plugin);
      registry.setup(mockCore);
      registry.start(mockCoreStart);

      expect(registry.getSetupContract('myplugin')).toBe(setupResult);
      expect(registry.getStartContract('myplugin')).toBe(startResult);
    });

    it('passes plugins map to start', () => {
      const registry = new PluginRegistry();
      const aSetup = { aValue: 42 };
      const pluginA = makePlugin('a');
      (pluginA.setup as ReturnType<typeof vi.fn>).mockReturnValue(aSetup);

      const pluginB = makePlugin('b', ['a']);
      registry.register(pluginA);
      registry.register(pluginB);

      registry.setup(mockCore);
      registry.start(mockCoreStart);

      const startCallArgs = (pluginB.start as ReturnType<typeof vi.fn>).mock.calls[0][0] as CoreStart;
      expect(startCallArgs.plugins['a']).toBe(aSetup);
    });
  });
});

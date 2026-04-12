import { describe, it, expect } from 'vitest';
import { EmbeddableFactoryRegistry } from './registry';
import type { EmbeddableFactory } from './types';

function makeFactory(type: string): EmbeddableFactory {
  return {
    type,
    buildEmbeddable: async () => ({
      api: {
        uuid: 'test-uuid',
        type,
        serializeState: () => ({ rawState: {} }),
      },
      Component: () => null,
    }),
  };
}

describe('EmbeddableFactoryRegistry', () => {
  it('registers and retrieves a factory', async () => {
    const registry = new EmbeddableFactoryRegistry();
    const factory = makeFactory('lens');
    registry.register('lens', async () => factory);

    const retrieved = await registry.get('lens');
    expect(retrieved).toBe(factory);
  });

  it('throws on duplicate registration', () => {
    const registry = new EmbeddableFactoryRegistry();
    registry.register('lens', async () => makeFactory('lens'));

    expect(() => registry.register('lens', async () => makeFactory('lens'))).toThrow(
      'Embeddable factory for type "lens" is already registered'
    );
  });

  it('throws on unknown type', async () => {
    const registry = new EmbeddableFactoryRegistry();

    await expect(registry.get('unknown')).rejects.toThrow(
      'No embeddable factory found for type "unknown"'
    );
  });
});

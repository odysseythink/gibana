import type { EmbeddableFactory } from './types';

export class EmbeddableFactoryRegistry {
  private factories = new Map<string, () => Promise<EmbeddableFactory>>();

  register(type: string, getFactory: () => Promise<EmbeddableFactory>): void {
    if (this.factories.has(type)) {
      throw new Error(`Embeddable factory for type "${type}" is already registered`);
    }
    this.factories.set(type, getFactory);
  }

  async get(type: string): Promise<EmbeddableFactory> {
    const getFactory = this.factories.get(type);
    if (!getFactory) {
      throw new Error(`No embeddable factory found for type "${type}"`);
    }
    return getFactory();
  }

  getTypes(): string[] {
    return Array.from(this.factories.keys());
  }
}

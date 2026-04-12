import type { ESQLVariable } from './types';

export class ESQLVariablesService {
  private variables = new Map<string, ESQLVariable>();

  set(name: string, variable: ESQLVariable): void {
    this.variables.set(name, variable);
  }

  get(name: string): ESQLVariable | undefined {
    return this.variables.get(name);
  }

  getAll(): ESQLVariable[] {
    return Array.from(this.variables.values());
  }

  remove(name: string): void {
    this.variables.delete(name);
  }
}

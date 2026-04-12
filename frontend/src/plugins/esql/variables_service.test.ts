import { describe, it, expect } from 'vitest';
import { ESQLVariablesService } from './variables_service';

describe('ESQLVariablesService', () => {
  it('set and get a variable', () => {
    const service = new ESQLVariablesService();
    service.set('myVar', { name: 'myVar', type: 'string', value: 'hello' });
    const result = service.get('myVar');
    expect(result).toEqual({ name: 'myVar', type: 'string', value: 'hello' });
  });

  it('getAll returns all variables', () => {
    const service = new ESQLVariablesService();
    service.set('varA', { name: 'varA', type: 'number', value: 42 });
    service.set('varB', { name: 'varB', type: 'boolean', value: true });
    const all = service.getAll();
    expect(all).toHaveLength(2);
    expect(all).toContainEqual({ name: 'varA', type: 'number', value: 42 });
    expect(all).toContainEqual({ name: 'varB', type: 'boolean', value: true });
  });

  it('remove deletes a variable', () => {
    const service = new ESQLVariablesService();
    service.set('toRemove', { name: 'toRemove', type: 'string', value: 'bye' });
    expect(service.get('toRemove')).toBeDefined();
    service.remove('toRemove');
    expect(service.get('toRemove')).toBeUndefined();
    expect(service.getAll()).toHaveLength(0);
  });
});

import { describe, it, expect } from 'vitest';
import { ExpressionExecutor } from './executor';
import { ExpressionsRegistry } from './registry';

function makeRegistry() {
  const registry = new ExpressionsRegistry();

  registry.registerFunction({
    name: 'double',
    help: 'Doubles the input number',
    args: {},
    fn: (input: number) => input * 2,
  });

  registry.registerFunction({
    name: 'add',
    help: 'Adds a value to the input',
    args: {
      value: { help: 'Value to add', required: true },
    },
    fn: (input: number, args: { value: number }) => input + args.value,
  });

  return registry;
}

describe('ExpressionExecutor', () => {
  it('executes a pipeline (double | add value=3 with input 5, expect 13)', async () => {
    const registry = makeRegistry();
    const executor = new ExpressionExecutor(registry);
    const result = await executor.execute('double | add value=3', 5);
    expect(result).toBe(13);
  });

  it('throws on unknown function', async () => {
    const registry = new ExpressionsRegistry();
    const executor = new ExpressionExecutor(registry);
    await expect(executor.execute('unknownFunc', null)).rejects.toThrow(
      'Unknown expression function: "unknownFunc"'
    );
  });
});

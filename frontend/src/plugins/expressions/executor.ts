import { parse } from './parser';
import type { ExpressionAST, ExpressionASTArgument } from './ast';
import type { ExpressionsRegistry } from './registry';

export class ExpressionExecutor {
  constructor(private registry: ExpressionsRegistry) {}

  async execute(expression: string, input?: unknown): Promise<unknown> {
    const ast = parse(expression);
    return this.executeAST(ast, input ?? null);
  }

  async executeAST(ast: ExpressionAST, input: unknown): Promise<unknown> {
    let current = input;

    for (const fnNode of ast.chain) {
      const fnDef = this.registry.getFunction(fnNode.function);
      if (!fnDef) {
        throw new Error(`Unknown expression function: "${fnNode.function}"`);
      }

      // Resolve arguments, recursively executing sub-expressions
      const resolvedArgs: Record<string, unknown> = {};
      for (const [argName, argValues] of Object.entries(fnNode.arguments)) {
        const resolved = await Promise.all(
          argValues.map((v) => this.resolveArgument(v, current))
        );
        // If there's only one value, unwrap it; otherwise keep as array
        resolvedArgs[argName] = resolved.length === 1 ? resolved[0] : resolved;
      }

      current = await fnDef.fn(current, resolvedArgs);
    }

    return current;
  }

  private async resolveArgument(
    arg: ExpressionASTArgument,
    input: unknown
  ): Promise<unknown> {
    if (typeof arg === 'object' && arg !== null && arg.type === 'expression') {
      return this.executeAST(arg, input);
    }
    return arg;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ExpressionFunctionDef<Input = any, Args = any, Output = any> {
  name: string;
  help: string;
  inputTypes?: string[];
  type?: string;
  args: Record<string, {
    types?: string[];
    required?: boolean;
    help: string;
    default?: unknown;
  }>;
  fn: (input: Input, args: Args) => Output | Promise<Output>;
}

export interface RenderHandlers {
  done: () => void;
  reload: () => void;
  event: (data: unknown) => void;
}

export interface ExpressionRendererDef {
  name: string;
  render: (domNode: HTMLElement, config: unknown, handlers: RenderHandlers) => void;
}

export class ExpressionsRegistry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private functions = new Map<string, ExpressionFunctionDef<any, any, any>>();
  private renderers = new Map<string, ExpressionRendererDef>();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  registerFunction(fn: ExpressionFunctionDef<any, any, any>): void {
    this.functions.set(fn.name, fn);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getFunction(name: string): ExpressionFunctionDef<any, any, any> | undefined {
    return this.functions.get(name);
  }

  registerRenderer(renderer: ExpressionRendererDef): void {
    this.renderers.set(renderer.name, renderer);
  }

  getRenderer(name: string): ExpressionRendererDef | undefined {
    return this.renderers.get(name);
  }
}

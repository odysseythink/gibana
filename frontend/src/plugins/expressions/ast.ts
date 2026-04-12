export interface ExpressionAST {
  type: 'expression';
  chain: ExpressionASTFunction[];
}

export interface ExpressionASTFunction {
  type: 'function';
  function: string;
  arguments: Record<string, ExpressionASTArgument[]>;
}

export type ExpressionASTArgument = string | number | boolean | ExpressionAST;

import { describe, it, expect } from 'vitest';
import { parse } from './parser';

describe('parse', () => {
  it('parses single function with string arg', () => {
    const ast = parse('myFunc arg="hello"');
    expect(ast.type).toBe('expression');
    expect(ast.chain).toHaveLength(1);
    expect(ast.chain[0].function).toBe('myFunc');
    expect(ast.chain[0].arguments['arg']).toEqual(['hello']);
  });

  it('parses pipeline (3 functions)', () => {
    const ast = parse('funcA | funcB | funcC');
    expect(ast.chain).toHaveLength(3);
    expect(ast.chain[0].function).toBe('funcA');
    expect(ast.chain[1].function).toBe('funcB');
    expect(ast.chain[2].function).toBe('funcC');
  });

  it('parses numeric arguments', () => {
    const ast = parse('myFunc count=42 ratio=3.14');
    expect(ast.chain[0].arguments['count']).toEqual([42]);
    expect(ast.chain[0].arguments['ratio']).toEqual([3.14]);
  });

  it('parses boolean arguments', () => {
    const ast = parse('myFunc enabled=true disabled=false');
    expect(ast.chain[0].arguments['enabled']).toEqual([true]);
    expect(ast.chain[0].arguments['disabled']).toEqual([false]);
  });

  it('parses sub-expressions', () => {
    const ast = parse('outer sub={inner arg="val"}');
    expect(ast.chain[0].function).toBe('outer');
    const subExpr = ast.chain[0].arguments['sub'][0];
    expect(typeof subExpr).toBe('object');
    expect((subExpr as { type: string }).type).toBe('expression');
    const subAst = subExpr as { type: 'expression'; chain: { function: string; arguments: Record<string, unknown[]> }[] };
    expect(subAst.chain[0].function).toBe('inner');
    expect(subAst.chain[0].arguments['arg']).toEqual(['val']);
  });

  it('parses multiple values for same argument', () => {
    const ast = parse('myFunc tag="a" tag="b" tag="c"');
    expect(ast.chain[0].arguments['tag']).toEqual(['a', 'b', 'c']);
  });
});

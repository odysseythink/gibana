package expressions

import (
	"context"
	"fmt"
)

// varsKey is the private context key used to store variables.
type varsKey struct{}

// Executor parses and executes expression pipelines.
type Executor struct {
	functions *FunctionRegistry
	types     *TypeRegistry
}

// NewExecutor returns an Executor backed by the given registries.
func NewExecutor(functions *FunctionRegistry, types *TypeRegistry) *Executor {
	return &Executor{
		functions: functions,
		types:     types,
	}
}

// Execute parses and executes an expression string.
func (e *Executor) Execute(ctx context.Context, expression string, input interface{}, variables map[string]interface{}) (interface{}, error) {
	ast, err := Parse(expression)
	if err != nil {
		return nil, fmt.Errorf("expressions: parse error: %w", err)
	}
	return e.ExecuteAST(ctx, ast, input, variables)
}

// ExecuteAST executes a pre-parsed AST.
func (e *Executor) ExecuteAST(ctx context.Context, ast *ExpressionAST, input interface{}, variables map[string]interface{}) (interface{}, error) {
	if variables != nil {
		ctx = context.WithValue(ctx, varsKey{}, variables)
	}
	return e.executeChain(ctx, ast.Chain, input)
}

// executeChain runs each function in the chain sequentially, piping output to input.
func (e *Executor) executeChain(ctx context.Context, chain []ExpressionASTFunc, input interface{}) (interface{}, error) {
	current := input
	for _, node := range chain {
		fn, ok := e.functions.Get(node.Function)
		if !ok {
			return nil, fmt.Errorf("expressions: unknown function %q", node.Function)
		}
		resolved, err := e.resolveArgs(ctx, node.Arguments, current)
		if err != nil {
			return nil, fmt.Errorf("expressions: resolving args for %q: %w", node.Function, err)
		}
		out, err := fn.Fn(ctx, current, resolved)
		if err != nil {
			return nil, fmt.Errorf("expressions: function %q failed: %w", node.Function, err)
		}
		current = out
	}
	return current, nil
}

// resolveArgs resolves arguments, executing sub-expressions where needed.
// Single-value args are unwrapped to a scalar; multi-value args keep the slice.
func (e *Executor) resolveArgs(ctx context.Context, args map[string][]interface{}, input interface{}) (map[string]interface{}, error) {
	resolved := make(map[string]interface{}, len(args))
	for name, vals := range args {
		resolvedVals := make([]interface{}, 0, len(vals))
		for _, v := range vals {
			rv, err := e.resolveValue(ctx, v, input)
			if err != nil {
				return nil, fmt.Errorf("arg %q: %w", name, err)
			}
			resolvedVals = append(resolvedVals, rv)
		}
		if len(resolvedVals) == 1 {
			resolved[name] = resolvedVals[0]
		} else {
			resolved[name] = resolvedVals
		}
	}
	return resolved, nil
}

// resolveValue resolves a single value — if it's a *ExpressionAST, execute it recursively.
func (e *Executor) resolveValue(ctx context.Context, val interface{}, input interface{}) (interface{}, error) {
	if sub, ok := val.(*ExpressionAST); ok {
		return e.executeChain(ctx, sub.Chain, input)
	}
	return val, nil
}

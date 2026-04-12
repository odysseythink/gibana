package expressions

import (
	"context"
	"testing"
)

func TestExecuteSingleFunction(t *testing.T) {
	fns := NewFunctionRegistry()
	fns.Register(&ExpressionFunction{
		Name: "add_one",
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return input.(float64) + 1, nil
		},
	})
	types := NewTypeRegistry()
	exec := NewExecutor(fns, types)

	result, err := exec.Execute(context.Background(), "add_one", 5.0, nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result != 6.0 {
		t.Errorf("expected 6.0, got %v", result)
	}
}

func TestExecutePipeline(t *testing.T) {
	fns := NewFunctionRegistry()
	fns.Register(&ExpressionFunction{
		Name: "double",
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return input.(float64) * 2, nil
		},
	})
	fns.Register(&ExpressionFunction{
		Name: "add",
		Args: map[string]ArgumentDef{
			"value": {Types: []string{"number"}, Required: true},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return input.(float64) + args["value"].(float64), nil
		},
	})
	types := NewTypeRegistry()
	exec := NewExecutor(fns, types)

	// double(5) = 10, add(10, 3) = 13
	result, err := exec.Execute(context.Background(), "double | add value=3", 5.0, nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result != 13.0 {
		t.Errorf("expected 13.0, got %v", result)
	}
}

func TestExecuteWithVariables(t *testing.T) {
	fns := NewFunctionRegistry()
	fns.Register(&ExpressionFunction{
		Name: "var",
		Args: map[string]ArgumentDef{
			"name": {Types: []string{"string"}, Required: true},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			name := args["name"].(string)
			vars := ctx.Value(varsKey{}).(map[string]interface{})
			return vars[name], nil
		},
	})
	types := NewTypeRegistry()
	exec := NewExecutor(fns, types)

	variables := map[string]interface{}{
		"myVar": "hello",
	}
	result, err := exec.Execute(context.Background(), `var name="myVar"`, nil, variables)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result != "hello" {
		t.Errorf("expected %q, got %v", "hello", result)
	}
}

func TestExecuteUnknownFunction(t *testing.T) {
	fns := NewFunctionRegistry()
	types := NewTypeRegistry()
	exec := NewExecutor(fns, types)

	_, err := exec.Execute(context.Background(), "nonexistent", nil, nil)
	if err == nil {
		t.Fatal("expected error for unknown function, got nil")
	}
}

func TestExecuteWithSubExpression(t *testing.T) {
	fns := NewFunctionRegistry()
	fns.Register(&ExpressionFunction{
		Name: "identity",
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return input, nil
		},
	})
	fns.Register(&ExpressionFunction{
		Name: "use_sub",
		Args: map[string]ArgumentDef{
			"sub": {Types: []string{"any"}, Required: true},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return args["sub"], nil
		},
	})
	types := NewTypeRegistry()
	exec := NewExecutor(fns, types)

	// use_sub runs identity as sub-expression with input 99; identity returns 99
	result, err := exec.Execute(context.Background(), "use_sub sub={identity}", 99, nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result != 99 {
		t.Errorf("expected 99, got %v", result)
	}
}

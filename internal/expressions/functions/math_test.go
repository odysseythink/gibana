package functions_test

import (
	"context"
	"testing"

	"github.com/odysseythink/gibana/internal/expressions"
	"github.com/odysseythink/gibana/internal/expressions/functions"
)

func TestMathFunction(t *testing.T) {
	reg := expressions.NewFunctionRegistry()
	functions.RegisterMathFunctions(reg)

	fn, ok := reg.Get("math")
	if !ok {
		t.Fatal("math function not registered")
	}

	tests := []struct {
		expression string
		want       float64
	}{
		{"2+3", 5},
		{"10/2", 5},
		{"3*4", 12},
		{"10-3", 7},
		{"(2+3)*4", 20},
		{"10/0", 0}, // division by zero — expect error, handled below
	}

	for _, tt := range tests {
		t.Run(tt.expression, func(t *testing.T) {
			args := map[string]interface{}{"expression": tt.expression}
			result, err := fn.Fn(context.Background(), nil, args)
			if tt.expression == "10/0" {
				if err == nil {
					t.Fatal("expected error for division by zero, got nil")
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			got, ok := result.(float64)
			if !ok {
				t.Fatalf("expected float64 result, got %T", result)
			}
			if got != tt.want {
				t.Errorf("math(%q) = %v, want %v", tt.expression, got, tt.want)
			}
		})
	}
}

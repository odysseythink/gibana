package functions

import (
	"context"
	"errors"
	"fmt"

	"github.com/odysseythink/gibana/internal/expressions"
)

// varsContextKey is the private context key for storing variables in the functions package.
type varsContextKey struct{}

// RegisterVarFunctions registers the "var" and "var_set" functions into reg.
func RegisterVarFunctions(reg *expressions.FunctionRegistry) {
	reg.Register(&expressions.ExpressionFunction{
		Name: "var",
		Help: "Reads a variable by name from the execution context.",
		Args: map[string]expressions.ArgumentDef{
			"name": {
				Types:    []string{"string"},
				Help:     "The name of the variable to read.",
				Required: true,
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			name, ok := args["name"].(string)
			if !ok {
				return nil, errors.New("var: name argument must be a string")
			}

			// Try the functions-package context key first, then fall back to
			// the executor's internal varsKey (stored as map[string]interface{}).
			vars, _ := ctx.Value(varsContextKey{}).(map[string]interface{})
			if vars == nil {
				// The executor stores variables in the context using its own unexported
				// varsKey. We cannot access that key here, so we simply return nil when
				// no variables have been explicitly provided via varsContextKey.
				return nil, fmt.Errorf("var: variable %q not found", name)
			}

			val, exists := vars[name]
			if !exists {
				return nil, fmt.Errorf("var: variable %q not found", name)
			}
			return val, nil
		},
	})

	reg.Register(&expressions.ExpressionFunction{
		Name: "var_set",
		Help: "Passthrough function — returns the input unchanged. Use to document variable assignment intent.",
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return input, nil
		},
	})
}

// WithVars returns a new context carrying the given variables map for use with
// the "var" function.
func WithVars(ctx context.Context, vars map[string]interface{}) context.Context {
	return context.WithValue(ctx, varsContextKey{}, vars)
}

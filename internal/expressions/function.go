package expressions

import "context"

// ExpressionFunction defines a callable function in the expression pipeline.
type ExpressionFunction struct {
	// Name is the unique identifier used in expression strings.
	Name string

	// Help is a human-readable description of the function.
	Help string

	// InputTypes lists the accepted input ExprTypes; nil means any input is accepted.
	InputTypes []string

	// Type is the output ExprType; empty means the type is inferred at runtime.
	Type string

	// Args defines the named arguments accepted by the function.
	Args map[string]ArgumentDef

	// Fn is the implementation of the function.
	Fn func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error)
}

// ArgumentDef describes a single named argument for an ExpressionFunction.
type ArgumentDef struct {
	// Types lists the allowed ExprTypes for this argument.
	Types []string

	// Help is a human-readable description of the argument.
	Help string

	// Required indicates the argument must be supplied by the caller.
	Required bool

	// Multi allows multiple values to be supplied for this argument.
	Multi bool

	// Default is used when the argument is not supplied and Required is false.
	Default interface{}
}

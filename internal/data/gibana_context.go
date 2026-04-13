package data

import (
	"context"

	"github.com/odysseythink/gibana/internal/expressions"
)

// NewGibanaContextFunction creates an expression function that injects query
// context (query, filters, timeRange, savedSearchId) but simply passes the
// input through unchanged. It is a passthrough enrichment step.
func NewGibanaContextFunction() *expressions.ExpressionFunction {
	return &expressions.ExpressionFunction{
		Name: "gibana_context",
		Help: "Injects Gibana query context (query, filters, timeRange) and passes input through.",
		Args: map[string]expressions.ArgumentDef{
			"q": {
				Types:    []string{"string"},
				Help:     "Optional JSON query string.",
				Required: false,
			},
			"filters": {
				Types:    []string{"string"},
				Help:     "Optional JSON filters array.",
				Required: false,
			},
			"timeRange": {
				Types:    []string{"string"},
				Help:     "Optional JSON time range ({from, to}).",
				Required: false,
			},
			"savedSearchId": {
				Types:    []string{"string"},
				Help:     "Optional saved search ID.",
				Required: false,
			},
		},
		Fn: func(_ context.Context, input interface{}, _ map[string]interface{}) (interface{}, error) {
			// Passthrough: return the input unchanged.
			return input, nil
		},
	}
}

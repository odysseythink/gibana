package expressions

import (
	"fmt"
	"strings"
)

// Format converts an ExpressionAST back to its string representation.
//
// Pipeline functions are joined with " | ".
// Arguments are formatted as name=value.
// String values are double-quoted.
// Boolean and numeric values are rendered without quotes.
// Sub-expressions are wrapped in {...}.
func Format(ast *ExpressionAST) string {
	parts := make([]string, 0, len(ast.Chain))
	for _, fn := range ast.Chain {
		parts = append(parts, formatFunction(fn))
	}
	return strings.Join(parts, " | ")
}

// formatFunction renders a single function call.
func formatFunction(fn ExpressionASTFunc) string {
	var sb strings.Builder
	sb.WriteString(fn.Function)
	for name, vals := range fn.Arguments {
		for _, v := range vals {
			sb.WriteByte(' ')
			sb.WriteString(name)
			sb.WriteByte('=')
			sb.WriteString(formatValue(v))
		}
	}
	return sb.String()
}

// formatValue renders a single argument value.
func formatValue(v interface{}) string {
	switch val := v.(type) {
	case string:
		return `"` + escapeString(val) + `"`
	case float64:
		// Render integers without a decimal point when possible.
		if val == float64(int64(val)) {
			return fmt.Sprintf("%d", int64(val))
		}
		return fmt.Sprintf("%g", val)
	case bool:
		if val {
			return "true"
		}
		return "false"
	case *ExpressionAST:
		return "{" + Format(val) + "}"
	default:
		return fmt.Sprintf("%v", val)
	}
}

// escapeString escapes double-quotes and backslashes in a string value.
func escapeString(s string) string {
	s = strings.ReplaceAll(s, `\`, `\\`)
	s = strings.ReplaceAll(s, `"`, `\"`)
	return s
}

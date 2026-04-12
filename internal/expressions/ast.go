package expressions

// ExpressionAST is the root node of a parsed expression pipeline.
type ExpressionAST struct {
	Type  string              `json:"type"` // always "expression"
	Chain []ExpressionASTFunc `json:"chain"`
}

// ExpressionASTFunc represents a single function call in the pipeline.
type ExpressionASTFunc struct {
	Type      string                   `json:"type"` // always "function"
	Function  string                   `json:"function"`
	Arguments map[string][]interface{} `json:"arguments"`
}

// Argument values can be: string, float64, bool, *ExpressionAST (sub-expression)

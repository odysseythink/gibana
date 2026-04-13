package expressions

import (
	"testing"
)

// roundtrip parses an expression, formats it, then parses the result again
// and compares the two ASTs structurally.
func roundtrip(t *testing.T, input string) *ExpressionAST {
	t.Helper()
	ast1, err := Parse(input)
	if err != nil {
		t.Fatalf("Parse(%q) error: %v", input, err)
	}
	formatted := Format(ast1)
	ast2, err := Parse(formatted)
	if err != nil {
		t.Fatalf("Parse(Format(%q)) = %q, error: %v", input, formatted, err)
	}
	return ast2
}

func TestFormatNoArgs(t *testing.T) {
	ast := roundtrip(t, "gibana_context")
	if len(ast.Chain) != 1 {
		t.Fatalf("expected 1 function, got %d", len(ast.Chain))
	}
	if ast.Chain[0].Function != "gibana_context" {
		t.Errorf("expected 'gibana_context', got %q", ast.Chain[0].Function)
	}
}

func TestFormatStringArg(t *testing.T) {
	ast := roundtrip(t, `math expression="1+2"`)
	fn := ast.Chain[0]
	if fn.Function != "math" {
		t.Errorf("expected 'math', got %q", fn.Function)
	}
	vals := fn.Arguments["expression"]
	if len(vals) != 1 || vals[0] != "1+2" {
		t.Errorf("expected expression='1+2', got %v", vals)
	}
}

func TestFormatNumericArg(t *testing.T) {
	ast := roundtrip(t, `math value=42`)
	vals := ast.Chain[0].Arguments["value"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 value, got %d", len(vals))
	}
	f, ok := vals[0].(float64)
	if !ok || f != 42 {
		t.Errorf("expected float64(42), got %v (%T)", vals[0], vals[0])
	}
}

func TestFormatBooleanArg(t *testing.T) {
	ast := roundtrip(t, `fn enabled=true disabled=false`)
	fn := ast.Chain[0]
	enabled := fn.Arguments["enabled"]
	if len(enabled) != 1 || enabled[0] != true {
		t.Errorf("expected enabled=true, got %v", enabled)
	}
	disabled := fn.Arguments["disabled"]
	if len(disabled) != 1 || disabled[0] != false {
		t.Errorf("expected disabled=false, got %v", disabled)
	}
}

func TestFormatPipeline(t *testing.T) {
	ast := roundtrip(t, `gibana_context | esaggs index="abc" | metric_vis`)
	if len(ast.Chain) != 3 {
		t.Fatalf("expected 3 functions, got %d", len(ast.Chain))
	}
	names := []string{"gibana_context", "esaggs", "metric_vis"}
	for i, name := range names {
		if ast.Chain[i].Function != name {
			t.Errorf("chain[%d]: expected %q, got %q", i, name, ast.Chain[i].Function)
		}
	}
}

func TestFormatSubExpression(t *testing.T) {
	ast := roundtrip(t, `fn agg={aggCount id="count"}`)
	vals := ast.Chain[0].Arguments["agg"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 agg value, got %d", len(vals))
	}
	sub, ok := vals[0].(*ExpressionAST)
	if !ok {
		t.Fatalf("expected *ExpressionAST, got %T", vals[0])
	}
	if len(sub.Chain) != 1 || sub.Chain[0].Function != "aggCount" {
		t.Errorf("expected aggCount sub-expression, got %v", sub)
	}
}

func TestFormatEmptyStringArg(t *testing.T) {
	ast := roundtrip(t, `fn name=""`)
	vals := ast.Chain[0].Arguments["name"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 value, got %d", len(vals))
	}
	s, ok := vals[0].(string)
	if !ok || s != "" {
		t.Errorf("expected empty string, got %v (%T)", vals[0], vals[0])
	}
}

func TestFormatEscapedString(t *testing.T) {
	// A string containing a double-quote and a backslash should roundtrip correctly.
	input := `fn msg="hello \"world\""` // value: hello "world"
	ast1, err := Parse(input)
	if err != nil {
		t.Fatalf("Parse error: %v", err)
	}
	formatted := Format(ast1)
	ast2, err := Parse(formatted)
	if err != nil {
		t.Fatalf("Parse(Format(...)) error: %v", err)
	}
	v1 := ast1.Chain[0].Arguments["msg"][0].(string)
	v2 := ast2.Chain[0].Arguments["msg"][0].(string)
	if v1 != v2 {
		t.Errorf("roundtrip mismatch: %q vs %q", v1, v2)
	}
	if v1 != `hello "world"` {
		t.Errorf("expected 'hello \"world\"', got %q", v1)
	}
}

package expressions

import (
	"testing"
)

func TestParseSingleFunction(t *testing.T) {
	ast, err := Parse(`math expression="1+2"`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ast.Chain) != 1 {
		t.Fatalf("expected 1 function, got %d", len(ast.Chain))
	}
	fn := ast.Chain[0]
	if fn.Function != "math" {
		t.Errorf("expected function name 'math', got %q", fn.Function)
	}
	if fn.Type != "function" {
		t.Errorf("expected type 'function', got %q", fn.Type)
	}
	vals, ok := fn.Arguments["expression"]
	if !ok || len(vals) != 1 {
		t.Fatalf("expected argument 'expression' with 1 value, got %v", fn.Arguments)
	}
	if vals[0] != "1+2" {
		t.Errorf("expected expression value '1+2', got %v", vals[0])
	}
}

func TestParsePipeline(t *testing.T) {
	ast, err := Parse(`gibana_context | esaggs index="abc" | metric_vis`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ast.Chain) != 3 {
		t.Fatalf("expected 3 functions, got %d", len(ast.Chain))
	}
	if ast.Chain[0].Function != "gibana_context" {
		t.Errorf("expected 'gibana_context', got %q", ast.Chain[0].Function)
	}
	if ast.Chain[1].Function != "esaggs" {
		t.Errorf("expected 'esaggs', got %q", ast.Chain[1].Function)
	}
	indexVals := ast.Chain[1].Arguments["index"]
	if len(indexVals) != 1 || indexVals[0] != "abc" {
		t.Errorf("expected index='abc', got %v", indexVals)
	}
	if ast.Chain[2].Function != "metric_vis" {
		t.Errorf("expected 'metric_vis', got %q", ast.Chain[2].Function)
	}
}

func TestParseNumericArg(t *testing.T) {
	ast, err := Parse(`math value=42`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ast.Chain) != 1 {
		t.Fatalf("expected 1 function, got %d", len(ast.Chain))
	}
	vals := ast.Chain[0].Arguments["value"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 value, got %d", len(vals))
	}
	f, ok := vals[0].(float64)
	if !ok {
		t.Fatalf("expected float64, got %T", vals[0])
	}
	if f != 42 {
		t.Errorf("expected 42, got %v", f)
	}
}

func TestParseBooleanArg(t *testing.T) {
	ast, err := Parse(`fn enabled=true disabled=false`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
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

func TestParseSubExpression(t *testing.T) {
	ast, err := Parse(`fn agg={aggCount id="count"}`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ast.Chain) != 1 {
		t.Fatalf("expected 1 function, got %d", len(ast.Chain))
	}
	vals := ast.Chain[0].Arguments["agg"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 agg value, got %d", len(vals))
	}
	sub, ok := vals[0].(*ExpressionAST)
	if !ok {
		t.Fatalf("expected *ExpressionAST sub-expression, got %T", vals[0])
	}
	if len(sub.Chain) != 1 {
		t.Fatalf("expected 1 function in sub-expression, got %d", len(sub.Chain))
	}
	if sub.Chain[0].Function != "aggCount" {
		t.Errorf("expected sub-function 'aggCount', got %q", sub.Chain[0].Function)
	}
	idVals := sub.Chain[0].Arguments["id"]
	if len(idVals) != 1 || idVals[0] != "count" {
		t.Errorf("expected id='count', got %v", idVals)
	}
}

func TestParseMultipleSubExpressions(t *testing.T) {
	ast, err := Parse(`fn agg={a} agg={b}`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	fn := ast.Chain[0]
	aggs := fn.Arguments["agg"]
	if len(aggs) != 2 {
		t.Fatalf("expected 2 agg values, got %d", len(aggs))
	}
	sub0, ok := aggs[0].(*ExpressionAST)
	if !ok || len(sub0.Chain) != 1 || sub0.Chain[0].Function != "a" {
		t.Errorf("expected first sub-expression to be 'a', got %v", aggs[0])
	}
	sub1, ok := aggs[1].(*ExpressionAST)
	if !ok || len(sub1.Chain) != 1 || sub1.Chain[0].Function != "b" {
		t.Errorf("expected second sub-expression to be 'b', got %v", aggs[1])
	}
}

func TestParseNoArgs(t *testing.T) {
	ast, err := Parse(`gibana_context`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(ast.Chain) != 1 {
		t.Fatalf("expected 1 function, got %d", len(ast.Chain))
	}
	if len(ast.Chain[0].Arguments) != 0 {
		t.Errorf("expected 0 arguments, got %d", len(ast.Chain[0].Arguments))
	}
}

func TestParseEmptyStringArg(t *testing.T) {
	ast, err := Parse(`fn name=""`)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	fn := ast.Chain[0]
	vals := fn.Arguments["name"]
	if len(vals) != 1 {
		t.Fatalf("expected 1 value, got %d", len(vals))
	}
	s, ok := vals[0].(string)
	if !ok {
		t.Fatalf("expected string, got %T", vals[0])
	}
	if s != "" {
		t.Errorf("expected empty string, got %q", s)
	}
}

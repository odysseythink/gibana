package data

import (
	"context"
	"testing"

	"github.com/odysseythink/gibana/internal/expressions"
)

func TestGibanaContextFunction_Passthrough(t *testing.T) {
	fn := NewGibanaContextFunction()

	if fn.Name != "gibana_context" {
		t.Errorf("expected name gibana_context, got %s", fn.Name)
	}

	// Nil input passes through.
	result, err := fn.Fn(context.Background(), nil, map[string]interface{}{})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result != nil {
		t.Errorf("expected nil input to pass through as nil, got %v", result)
	}

	// Datatable input passes through unchanged.
	dt := &expressions.Datatable{
		Columns: []expressions.DatatableColumn{
			{ID: "col1", Name: "Column 1", Meta: expressions.ColumnMeta{Type: "string"}},
		},
		Rows: []expressions.DatatableRow{
			{"col1": "hello"},
		},
	}

	result2, err := fn.Fn(context.Background(), dt, map[string]interface{}{
		"q":             `{"match_all":{}}`,
		"filters":       `[]`,
		"timeRange":     `{"from":"now-15m","to":"now"}`,
		"savedSearchId": "my-search",
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	outDT, ok := result2.(*expressions.Datatable)
	if !ok {
		t.Fatalf("expected *expressions.Datatable, got %T", result2)
	}
	if outDT != dt {
		t.Error("expected the same Datatable pointer to be returned")
	}
	if len(outDT.Rows) != 1 {
		t.Errorf("expected 1 row, got %d", len(outDT.Rows))
	}
}

func TestGibanaContextFunction_StringInput(t *testing.T) {
	fn := NewGibanaContextFunction()

	input := "raw string value"
	result, err := fn.Fn(context.Background(), input, map[string]interface{}{})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result.(string) != input {
		t.Errorf("expected %q, got %v", input, result)
	}
}

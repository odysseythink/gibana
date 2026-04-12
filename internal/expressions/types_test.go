package expressions

import (
	"testing"
)

func TestDatatableColumnAccess(t *testing.T) {
	dt := &Datatable{
		Columns: []DatatableColumn{
			{ID: "col1", Name: "First Column", Meta: ColumnMeta{Type: "string"}},
			{ID: "col2", Name: "Second Column", Meta: ColumnMeta{Type: "number"}},
		},
		Rows: []DatatableRow{
			{"col1": "hello", "col2": 42},
		},
	}

	col := dt.GetColumn("col1")
	if col == nil {
		t.Fatal("expected to find col1, got nil")
	}
	if col.Name != "First Column" {
		t.Errorf("expected Name %q, got %q", "First Column", col.Name)
	}
	if col.Meta.Type != "string" {
		t.Errorf("expected Meta.Type %q, got %q", "string", col.Meta.Type)
	}

	col2 := dt.GetColumn("col2")
	if col2 == nil {
		t.Fatal("expected to find col2, got nil")
	}
	if col2.Meta.Type != "number" {
		t.Errorf("expected Meta.Type %q, got %q", "number", col2.Meta.Type)
	}

	missing := dt.GetColumn("nonexistent")
	if missing != nil {
		t.Errorf("expected nil for missing column, got %+v", missing)
	}
}

func TestRenderType(t *testing.T) {
	r := &ExpressionValueRender{
		As:    "vega",
		Value: map[string]interface{}{"spec": "{}"},
	}
	if r.ExprType() != "render" {
		t.Errorf("expected ExprType() %q, got %q", "render", r.ExprType())
	}
}

package data

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/odysseythink/gibana/internal/expressions"
)

func TestEsdocsFunction_TwoHits(t *testing.T) {
	esResponse := map[string]interface{}{
		"took":      1,
		"timed_out": false,
		"hits": map[string]interface{}{
			"total": map[string]interface{}{"value": 2},
			"hits": []interface{}{
				map[string]interface{}{
					"_id":    "doc1",
					"_index": "logs-2024",
					"_source": map[string]interface{}{
						"message": "hello world",
						"level":   "info",
						"count":   float64(42),
					},
				},
				map[string]interface{}{
					"_id":    "doc2",
					"_index": "logs-2024",
					"_source": map[string]interface{}{
						"message": "error occurred",
						"level":   "error",
						"count":   float64(1),
					},
				},
			},
		},
	}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(esResponse)
	}))
	defer srv.Close()

	fn := NewEsdocsFunction(srv.URL, srv.Client(), "", "")

	args := map[string]interface{}{
		"index": "logs-*",
	}

	result, err := fn.Fn(context.Background(), nil, args)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	dt, ok := result.(*expressions.Datatable)
	if !ok {
		t.Fatalf("expected *expressions.Datatable, got %T", result)
	}

	if len(dt.Rows) != 2 {
		t.Errorf("expected 2 rows, got %d", len(dt.Rows))
	}

	// Verify columns are discovered.
	colIDs := make(map[string]bool)
	for _, col := range dt.Columns {
		colIDs[col.ID] = true
	}
	for _, expected := range []string{"_id", "message", "level", "count"} {
		if !colIDs[expected] {
			t.Errorf("expected column %q to exist", expected)
		}
	}

	// Verify first row.
	var row0 expressions.DatatableRow
	for _, r := range dt.Rows {
		if r["_id"] == "doc1" {
			row0 = r
			break
		}
	}
	if row0 == nil {
		t.Fatal("could not find row with _id=doc1")
	}
	if row0["message"] != "hello world" {
		t.Errorf("expected message='hello world', got %v", row0["message"])
	}
	if row0["level"] != "info" {
		t.Errorf("expected level='info', got %v", row0["level"])
	}
	if row0["count"] != float64(42) {
		t.Errorf("expected count=42, got %v", row0["count"])
	}

	// Verify second row.
	var row1 expressions.DatatableRow
	for _, r := range dt.Rows {
		if r["_id"] == "doc2" {
			row1 = r
			break
		}
	}
	if row1 == nil {
		t.Fatal("could not find row with _id=doc2")
	}
	if row1["message"] != "error occurred" {
		t.Errorf("expected message='error occurred', got %v", row1["message"])
	}
}

func TestEsdocsFunction_MissingIndex(t *testing.T) {
	fn := NewEsdocsFunction("http://localhost:9200", http.DefaultClient, "", "")

	_, err := fn.Fn(context.Background(), nil, map[string]interface{}{})
	if err == nil {
		t.Fatal("expected error for missing index, got nil")
	}
}

func TestEsdocsFunction_WithQuery(t *testing.T) {
	var capturedBody map[string]interface{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewDecoder(r.Body).Decode(&capturedBody)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{"hits": []interface{}{}},
		})
	}))
	defer srv.Close()

	fn := NewEsdocsFunction(srv.URL, srv.Client(), "", "")

	args := map[string]interface{}{
		"index": "logs-*",
		"query": `{"match":{"level":"error"}}`,
		"size":  float64(100),
		"sort":  `[{"@timestamp":"desc"}]`,
	}

	result, err := fn.Fn(context.Background(), nil, args)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	dt := result.(*expressions.Datatable)
	if len(dt.Rows) != 0 {
		t.Errorf("expected 0 rows, got %d", len(dt.Rows))
	}

	// Verify the request body was constructed correctly.
	if capturedBody["size"] != float64(100) {
		t.Errorf("expected size=100, got %v", capturedBody["size"])
	}
	if capturedBody["query"] == nil {
		t.Error("expected query in request body")
	}
	if capturedBody["sort"] == nil {
		t.Error("expected sort in request body")
	}
}

package data

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/odysseythink/gibana/internal/expressions"
)

func TestEsaggsFunction_TermsAgg(t *testing.T) {
	// Build a mock ES server that returns a terms aggregation response.
	esResponse := map[string]interface{}{
		"took":      1,
		"timed_out": false,
		"hits":      map[string]interface{}{"total": map[string]interface{}{"value": 100}},
		"aggregations": map[string]interface{}{
			"agg_terms_status": map[string]interface{}{
				"buckets": []interface{}{
					map[string]interface{}{
						"key":       "200",
						"doc_count": 60,
					},
					map[string]interface{}{
						"key":       "404",
						"doc_count": 40,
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

	fn := NewEsaggsFunction(srv.URL, srv.Client(), "", "")

	aggsConfig := []aggConfig{
		{
			ID:      "agg_terms_status",
			Type:    "terms",
			Schema:  "bucket",
			Enabled: true,
			Params:  map[string]interface{}{"field": "status"},
		},
		{
			ID:     "agg_count",
			Type:   "count",
			Schema: "metric",
			Label:  "Count",
		},
	}
	aggsJSON, _ := json.Marshal(aggsConfig)

	args := map[string]interface{}{
		"index": "logs-*",
		"aggs":  string(aggsJSON),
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

	// Verify column IDs.
	colIDs := make(map[string]bool)
	for _, col := range dt.Columns {
		colIDs[col.ID] = true
	}
	if !colIDs["agg_terms_status"] {
		t.Error("expected column agg_terms_status")
	}
	if !colIDs["agg_count"] {
		t.Error("expected column agg_count")
	}

	// Verify first row.
	row0 := dt.Rows[0]
	if row0["agg_terms_status"] != "200" {
		t.Errorf("expected row0 agg_terms_status = 200, got %v", row0["agg_terms_status"])
	}
	if row0["agg_count"] != float64(60) {
		t.Errorf("expected row0 agg_count = 60, got %v", row0["agg_count"])
	}

	// Verify second row.
	row1 := dt.Rows[1]
	if row1["agg_terms_status"] != "404" {
		t.Errorf("expected row1 agg_terms_status = 404, got %v", row1["agg_terms_status"])
	}
	if row1["agg_count"] != float64(40) {
		t.Errorf("expected row1 agg_count = 40, got %v", row1["agg_count"])
	}
}

func TestEsaggsFunction_MissingIndex(t *testing.T) {
	fn := NewEsaggsFunction("http://localhost:9200", http.DefaultClient, "", "")

	_, err := fn.Fn(context.Background(), nil, map[string]interface{}{})
	if err == nil {
		t.Fatal("expected error for missing index, got nil")
	}
}

func TestBuildAggsDSL(t *testing.T) {
	configs := []aggConfig{
		{ID: "b1", Type: "terms", Schema: "bucket", Params: map[string]interface{}{"field": "host"}},
		{ID: "m1", Type: "avg", Schema: "metric", Params: map[string]interface{}{"field": "latency"}},
	}
	dsl := buildAggsDSL(configs)

	b1, ok := dsl["b1"].(map[string]interface{})
	if !ok {
		t.Fatalf("expected b1 agg, got %T", dsl["b1"])
	}
	if _, ok := b1["terms"]; !ok {
		t.Error("expected terms key in b1")
	}
	innerAggs, ok := b1["aggs"].(map[string]interface{})
	if !ok {
		t.Fatalf("expected inner aggs, got %T", b1["aggs"])
	}
	if _, ok := innerAggs["m1"]; !ok {
		t.Error("expected m1 metric in inner aggs")
	}
}

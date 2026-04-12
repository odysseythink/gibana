// internal/esql/routes_test.go
package esql

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestQueryHandler_Success(t *testing.T) {
	// Mock Elasticsearch server that handles /_query
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/_query" && r.Method == http.MethodPost {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"columns": []interface{}{},
				"values":  []interface{}{},
			})
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer es.Close()

	handler := NewQueryHandler(es.URL, es.Client(), "", "")
	body := `{"query":"FROM test-index | LIMIT 10"}`
	req := httptest.NewRequest(http.MethodPost, "/internal/esql", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d; body: %s", w.Code, w.Body.String())
	}
}

func TestQueryHandler_EmptyQuery(t *testing.T) {
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	defer es.Close()

	handler := NewQueryHandler(es.URL, es.Client(), "", "")
	// Empty query should be rejected before reaching ES
	body := `{"query":"   "}`
	req := httptest.NewRequest(http.MethodPost, "/internal/esql", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	handler(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for empty query, got %d", w.Code)
	}
}

func TestSourcesHandler_Success(t *testing.T) {
	// Mock Elasticsearch server that handles /_cat/indices
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/_cat/indices") {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			json.NewEncoder(w).Encode([]map[string]string{
				{"index": "my-index"},
				{"index": "another-index"},
				{"index": ".hidden-index"}, // should be filtered
			})
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer es.Close()

	handler := NewSourcesHandler(es.URL, es.Client(), "", "")
	req := httptest.NewRequest(http.MethodGet, "/internal/esql/sources", nil)
	w := httptest.NewRecorder()

	handler(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d; body: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse response: %v", err)
	}

	sources, ok := resp["sources"].([]interface{})
	if !ok {
		t.Fatalf("expected sources array in response")
	}
	// .hidden-index should be filtered
	for _, s := range sources {
		if strings.HasPrefix(s.(string), ".") {
			t.Errorf("hidden index %q should be filtered from sources", s)
		}
	}
	if len(sources) != 2 {
		t.Errorf("expected 2 sources (hidden filtered), got %d", len(sources))
	}
}

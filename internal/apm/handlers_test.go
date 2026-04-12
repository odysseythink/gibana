// internal/apm/handlers_test.go
package apm

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/go-chi/chi/v5"
)

func newTestESServer(t *testing.T) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{
				"total": map[string]interface{}{"value": 0},
				"hits":  []interface{}{},
			},
			"aggregations": map[string]interface{}{
				"services": map[string]interface{}{
					"buckets": []interface{}{
						map[string]interface{}{
							"key":       "my-service",
							"doc_count": 10,
							"avg_duration": map[string]interface{}{"value": 5000.0},
							"language": map[string]interface{}{
								"buckets": []interface{}{
									map[string]interface{}{"key": "go", "doc_count": 10},
								},
							},
						},
					},
				},
			},
		})
	}))
}

func TestHandleListServices(t *testing.T) {
	es := newTestESServer(t)
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Get("/api/apm/services", h.HandleListServices)

	req := httptest.NewRequest(http.MethodGet, "/api/apm/services", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}

	var resp map[string]interface{}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	services, ok := resp["services"].([]interface{})
	if !ok {
		t.Fatal("expected services array in response")
	}
	if len(services) != 1 {
		t.Errorf("expected 1 service, got %d", len(services))
	}
}

func TestHandleGetTrace(t *testing.T) {
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{
				"total": map[string]interface{}{"value": 0},
				"hits":  []interface{}{},
			},
		})
	}))
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Get("/api/apm/traces/{traceId}", h.HandleGetTrace)

	req := httptest.NewRequest(http.MethodGet, "/api/apm/traces/abc123", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}

	var resp map[string]interface{}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if resp["id"] != "abc123" {
		t.Errorf("expected trace id abc123, got %v", resp["id"])
	}
}

// internal/infra/handlers_test.go
package infra

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/go-chi/chi/v5"
)

func newEmptyESServer(t *testing.T) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{
				"total": map[string]interface{}{"value": 0},
				"hits":  []interface{}{},
			},
			"aggregations": map[string]interface{}{
				"hosts": map[string]interface{}{
					"buckets": []interface{}{
						map[string]interface{}{
							"key":       "host-1",
							"doc_count": 5,
							"avg_cpu":   map[string]interface{}{"value": 0.45},
							"avg_mem":   map[string]interface{}{"value": 0.70},
							"avg_disk":  map[string]interface{}{"value": 0.30},
							"latest": map[string]interface{}{
								"hits": map[string]interface{}{
									"hits": []interface{}{
										map[string]interface{}{
											"_source": map[string]interface{}{
												"@timestamp": "2024-01-01T00:00:00Z",
											},
										},
									},
								},
							},
						},
					},
				},
				"over_time": map[string]interface{}{
					"buckets": []interface{}{},
				},
			},
		})
	}))
}

func TestHandleListHosts(t *testing.T) {
	es := newEmptyESServer(t)
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Get("/api/infra/hosts", h.HandleListHosts)

	req := httptest.NewRequest(http.MethodGet, "/api/infra/hosts", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}

	var resp map[string]interface{}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	hosts, ok := resp["hosts"].([]interface{})
	if !ok {
		t.Fatal("expected hosts array in response")
	}
	if len(hosts) != 1 {
		t.Errorf("expected 1 host, got %d", len(hosts))
	}
}

func TestHandleGetHostMetrics(t *testing.T) {
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{
				"total": map[string]interface{}{"value": 0},
				"hits":  []interface{}{},
			},
			"aggregations": map[string]interface{}{
				"over_time": map[string]interface{}{
					"buckets": []interface{}{},
				},
			},
		})
	}))
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Get("/api/infra/hosts/{id}/metrics", h.HandleGetHostMetrics)

	req := httptest.NewRequest(http.MethodGet, "/api/infra/hosts/host-1/metrics", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}

	var resp map[string]interface{}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if resp["hostId"] != "host-1" {
		t.Errorf("expected hostId=host-1, got %v", resp["hostId"])
	}
}

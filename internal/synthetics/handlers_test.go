// internal/synthetics/handlers_test.go
package synthetics

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/odysseythink/gibana/internal/savedobj"
)

func newTestStore(t *testing.T) *savedobj.Store {
	t.Helper()
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case strings.Contains(r.URL.Path, "/_doc/") && r.Method == http.MethodPut:
			json.NewEncoder(w).Encode(map[string]interface{}{"_id": "test-id", "result": "created"})
		case strings.Contains(r.URL.Path, "/_search"):
			json.NewEncoder(w).Encode(map[string]interface{}{
				"hits": map[string]interface{}{
					"total": map[string]interface{}{"value": 0},
					"hits":  []interface{}{},
				},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	t.Cleanup(es.Close)
	store := savedobj.NewStore(es.URL, es.Client(), "", "")
	return store
}

func TestHandleList(t *testing.T) {
	store := newTestStore(t)
	svc := NewService(store)
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Get("/api/synthetics/monitors", h.HandleList)

	req := httptest.NewRequest(http.MethodGet, "/api/synthetics/monitors", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if _, ok := resp["monitors"]; !ok {
		t.Error("expected monitors key in response")
	}
}

func TestHandleCreateValidation(t *testing.T) {
	store := newTestStore(t)
	svc := NewService(store)
	h := NewHandlers(svc)

	r := chi.NewRouter()
	r.Post("/api/synthetics/monitors", h.HandleCreate)

	// Missing name — should 400
	body := `{"type":"http","intervalSeconds":30}`
	req := httptest.NewRequest(http.MethodPost, "/api/synthetics/monitors", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

// internal/proxy/proxy_test.go
package proxy

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSearchProxy(t *testing.T) {
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/test-index/_search" {
			json.NewEncoder(w).Encode(map[string]interface{}{
				"hits": map[string]interface{}{
					"total": map[string]interface{}{"value": 1},
					"hits":  []interface{}{},
				},
			})
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer es.Close()

	p := New(es.URL, es.Client(), "", "")
	body := `{"index":"test-index","body":{"query":{"match_all":{}}}}`
	req := httptest.NewRequest(http.MethodPost, "/internal/search/es", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	p.HandleSearch(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
}

func TestConsoleProxyBlockedPath(t *testing.T) {
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	defer es.Close()

	p := New(es.URL, es.Client(), "", "")
	body := `{"method":"DELETE","path":"/_shutdown"}`
	req := httptest.NewRequest(http.MethodPost, "/api/console/proxy", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("kbn-xsrf", "true")
	w := httptest.NewRecorder()

	p.HandleConsole(w, req)

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403 for blocked path, got %d", w.Code)
	}
}

// internal/watcher/handlers_test.go
package watcher

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHandlersConstruction(t *testing.T) {
	h := NewHandlers("http://localhost:9200", &http.Client{}, "user", "pass")
	if h == nil {
		t.Fatal("expected non-nil Handlers")
	}
	if h.esURL != "http://localhost:9200" {
		t.Errorf("unexpected esURL: %s", h.esURL)
	}
}

func TestHandleListReturnsBadGatewayWhenESUnreachable(t *testing.T) {
	h := NewHandlers("http://127.0.0.1:19999", &http.Client{}, "", "")
	req := httptest.NewRequest(http.MethodGet, "/api/watcher/watches", nil)
	rr := httptest.NewRecorder()
	h.HandleList(rr, req)
	if rr.Code != http.StatusBadGateway {
		t.Errorf("expected 502, got %d", rr.Code)
	}
}

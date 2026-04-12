// internal/status/status_test.go
package status

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestStatusHealthy(t *testing.T) {
	esURL := "http://localhost:9200"
	handler := NewHandler(esURL, nil, "", "")

	req := httptest.NewRequest(http.MethodGet, "/api/status", nil)
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}

	var resp StatusResponse
	json.NewDecoder(w.Body).Decode(&resp)

	if resp.Status.Overall.Level != "available" {
		t.Errorf("expected level 'available', got %q", resp.Status.Overall.Level)
	}
	if resp.Version.Number == "" {
		t.Error("expected version number")
	}
}

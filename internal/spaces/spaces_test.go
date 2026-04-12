package spaces

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/odysseythink/gibana/internal/spacectx"
)

func TestMiddlewareDefault(t *testing.T) {
	called := false
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
		space := spacectx.FromContext(r.Context())
		if space != spacectx.DefaultSpaceID {
			t.Errorf("expected default space, got %s", space)
		}
	})

	handler := Middleware(next)
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, req)

	if !called {
		t.Error("expected next handler to be called")
	}
}

func TestMiddlewareReadsHeader(t *testing.T) {
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		space := spacectx.FromContext(r.Context())
		if space != "dev" {
			t.Errorf("expected dev space, got %s", space)
		}
	})

	handler := Middleware(next)
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	req.Header.Set("kbn-space", "dev")
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, req)
}

// internal/security/auth_test.go
package security

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func newTestAuthHandler() (*AuthHandler, *httptest.Server) {
	// Mock Elastigo that accepts admin/admin
	es := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/_security/user/_authenticate" {
			user, pass, ok := r.BasicAuth()
			if ok && user == "admin" && pass == "admin" {
				json.NewEncoder(w).Encode(map[string]interface{}{
					"username": "admin",
					"roles":    []string{"superuser"},
				})
				return
			}
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))

	hashKey, blockKey := DeriveKeys("test-master-secret")
	sm := NewSessionManager(hashKey, blockKey, "sid")
	ah := NewAuthHandler(es.URL, es.Client(), sm, 3600000)
	return ah, es
}

func TestLoginSuccess(t *testing.T) {
	ah, es := newTestAuthHandler()
	defer es.Close()

	body, _ := json.Marshal(map[string]string{"username": "admin", "password": "admin"})
	req := httptest.NewRequest(http.MethodPost, "/api/security/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("kbn-xsrf", "true")
	w := httptest.NewRecorder()

	ah.HandleLogin(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
	cookies := w.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected session cookie to be set")
	}
}

func TestLoginInvalidCredentials(t *testing.T) {
	ah, es := newTestAuthHandler()
	defer es.Close()

	body, _ := json.Marshal(map[string]string{"username": "admin", "password": "wrong"})
	req := httptest.NewRequest(http.MethodPost, "/api/security/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("kbn-xsrf", "true")
	w := httptest.NewRecorder()

	ah.HandleLogin(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestLogout(t *testing.T) {
	ah, es := newTestAuthHandler()
	defer es.Close()

	req := httptest.NewRequest(http.MethodGet, "/api/security/logout", nil)
	w := httptest.NewRecorder()

	ah.HandleLogout(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
	cookies := w.Result().Cookies()
	found := false
	for _, c := range cookies {
		if c.Name == "sid" && c.MaxAge < 0 {
			found = true
		}
	}
	if !found {
		t.Error("expected cookie to be cleared")
	}
}

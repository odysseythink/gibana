// internal/security/auth.go
package security

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

type AuthHandler struct {
	esURL          string
	esClient       *http.Client
	sessions       *SessionManager
	sessionTimeout time.Duration
}

func NewAuthHandler(esURL string, esClient *http.Client, sessions *SessionManager, timeoutMs int) *AuthHandler {
	return &AuthHandler{
		esURL:          esURL,
		esClient:       esClient,
		sessions:       sessions,
		sessionTimeout: time.Duration(timeoutMs) * time.Millisecond,
	}
}

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type esAuthResponse struct {
	Username string   `json:"username"`
	Roles    []string `json:"roles"`
}

func (ah *AuthHandler) HandleLogin(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	esReq, _ := http.NewRequest(http.MethodGet, ah.esURL+"/_security/user/_authenticate", nil)
	esReq.SetBasicAuth(req.Username, req.Password)

	esResp, err := ah.esClient.Do(esReq)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("Could not connect to Elastigo: %v", err))
		return
	}
	defer esResp.Body.Close()

	if esResp.StatusCode == http.StatusUnauthorized {
		srv.RespondError(w, http.StatusUnauthorized, "Invalid username or password")
		return
	}
	if esResp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(esResp.Body)
		srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("Elastigo auth error: %s", string(body)))
		return
	}

	var authResp esAuthResponse
	json.NewDecoder(esResp.Body).Decode(&authResp)

	session := &Session{
		Username: authResp.Username,
		Roles:    authResp.Roles,
		Expiry:   time.Now().Add(ah.sessionTimeout),
	}

	encoded, err := ah.sessions.Encode(session)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, "Failed to create session")
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     ah.sessions.CookieName(),
		Value:    encoded,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		Secure:   r.TLS != nil,
	})

	srv.RespondJSON(w, http.StatusOK, map[string]string{"username": authResp.Username})
}

func (ah *AuthHandler) HandleLogout(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     ah.sessions.CookieName(),
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})
	srv.RespondJSON(w, http.StatusOK, map[string]string{"message": "logged out"})
}

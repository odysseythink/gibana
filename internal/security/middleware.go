// internal/security/middleware.go
package security

import (
	"context"
	"net/http"
	"time"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

type contextKey string

const SessionContextKey contextKey = "session"

func GetSession(ctx context.Context) *Session {
	s, _ := ctx.Value(SessionContextKey).(*Session)
	return s
}

func AuthMiddleware(sessions *SessionManager, sessionTimeout time.Duration) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(sessions.CookieName())
			if err != nil {
				srv.RespondError(w, http.StatusUnauthorized, "Authentication required")
				return
			}

			session, err := sessions.Decode(cookie.Value)
			if err != nil {
				srv.RespondError(w, http.StatusUnauthorized, "Invalid or expired session")
				return
			}

			// Sliding window: refresh expiry
			session.Expiry = time.Now().Add(sessionTimeout)
			encoded, err := sessions.Encode(session)
			if err == nil {
				http.SetCookie(w, &http.Cookie{
					Name:     sessions.CookieName(),
					Value:    encoded,
					Path:     "/",
					HttpOnly: true,
					SameSite: http.SameSiteStrictMode,
					Secure:   r.TLS != nil,
				})
			}

			ctx := context.WithValue(r.Context(), SessionContextKey, session)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

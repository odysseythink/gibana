package spaces

import (
	"context"
	"net/http"

	"github.com/odysseythink/gibana/internal/spacectx"
)

// Middleware reads the kbn-space header and attaches the space ID to the request context.
// Defaults to "default" when the header is missing.
func Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		spaceID := r.Header.Get("kbn-space")
		if spaceID == "" {
			spaceID = spacectx.DefaultSpaceID
		}
		ctx := context.WithValue(r.Context(), spacectx.SpaceContextKey, spaceID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

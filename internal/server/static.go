// internal/serverapp/static.go
package server

import (
	"io/fs"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
)

var frontendFS fs.FS

func SetFrontendFS(f fs.FS) {
	frontendFS = f
}

func SetupStaticHandler(r chi.Router) {
	if frontendFS == nil {
		return
	}

	fileServer := http.FileServer(http.FS(frontendFS))

	serve := func(w http.ResponseWriter, r *http.Request) {
		// API routes that fell through to here are genuinely not found.
		if strings.HasPrefix(r.URL.Path, "/api/") || strings.HasPrefix(r.URL.Path, "/internal/") {
			http.NotFound(w, r)
			return
		}

		path := strings.TrimPrefix(r.URL.Path, "/")
		if path == "" {
			path = "index.html"
		}

		if _, err := fs.Stat(frontendFS, path); err != nil {
			// File not found, serve index.html for SPA client-side routing
			r.URL.Path = "/"
		}

		fileServer.ServeHTTP(w, r)
	}

	// Use NotFound as the SPA fallback so real API routes (mounted via
	// protectedRouter) are matched first; only unmatched paths land here.
	r.NotFound(serve)
	// Also handle method-mismatch (e.g. HEAD on API routes) by serving the SPA
	// only for non-API paths; API paths get 405.
	r.MethodNotAllowed(func(w http.ResponseWriter, req *http.Request) {
		if strings.HasPrefix(req.URL.Path, "/api/") || strings.HasPrefix(req.URL.Path, "/internal/") {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		serve(w, req)
	})
}

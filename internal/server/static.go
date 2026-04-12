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

	r.Get("/*", func(w http.ResponseWriter, r *http.Request) {
		// If the path starts with /api or /internal, it's not a static file
		if strings.HasPrefix(r.URL.Path, "/api/") || strings.HasPrefix(r.URL.Path, "/internal/") {
			http.NotFound(w, r)
			return
		}

		// Try to serve the file; if not found, serve index.html (SPA routing)
		path := strings.TrimPrefix(r.URL.Path, "/")
		if path == "" {
			path = "index.html"
		}

		if _, err := fs.Stat(frontendFS, path); err != nil {
			// File not found, serve index.html for SPA client-side routing
			r.URL.Path = "/"
		}

		fileServer.ServeHTTP(w, r)
	})
}

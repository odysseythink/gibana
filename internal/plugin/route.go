package plugin

import "github.com/go-chi/chi/v5"

// RouteRegistrar is an optional interface a Plugin may implement.
// If a plugin implements RouteRegistrar, the registry (or server wiring
// code) can call RegisterRoutes to mount the plugin's HTTP handlers.
type RouteRegistrar interface {
	RegisterRoutes(r chi.Router)
}

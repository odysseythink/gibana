package plugin

import (
	"context"
	"net/http"

	"github.com/go-chi/chi/v5"
)

// Plugin is the interface every gibana plugin must satisfy.
type Plugin interface {
	ID() string
	Dependencies() []string
	Setup(ctx SetupContext) error
	Start(ctx StartContext) error
	Stop(ctx context.Context) error
}

// SetupContext is passed to Plugin.Setup. It exposes the shared router,
// Elasticsearch connection details, raw config, and the APIs already
// registered by plugins that were set up earlier in dependency order.
type SetupContext struct {
	Router     chi.Router
	ESClient   *http.Client
	ESURL      string
	ESUser     string
	ESPass     string
	Config     interface{}
	PluginAPIs map[string]interface{}
}

// StartContext is passed to Plugin.Start once all plugins have been set up.
type StartContext struct {
	PluginAPIs map[string]interface{}
}

// internal/actions/plugin.go
package actions

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wires the actions Service and Handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "actions" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	p.svc = NewService(store)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/actions/connector_types", p.handlers.HandleListTypes)
	r.Get("/api/actions/connectors", p.handlers.HandleList)
	r.Post("/api/actions/connectors", p.handlers.HandleCreate)
	r.Get("/api/actions/connectors/{id}", p.handlers.HandleGet)
	r.Put("/api/actions/connectors/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/actions/connectors/{id}", p.handlers.HandleDelete)
	r.Post("/api/actions/connectors/{id}/_execute", p.handlers.HandleExecute)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

// Service returns the underlying service for use by other plugins.
func (p *Plugin) Service() *Service { return p.svc }

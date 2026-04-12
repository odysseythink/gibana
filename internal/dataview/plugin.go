package dataview

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wraps the dataview Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "data_views" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	p.svc = NewService(store)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/data_views", p.handlers.HandleList)
	r.Post("/api/data_views/data_view", p.handlers.HandleCreate)
	r.Get("/api/data_views/data_view/{id}", p.handlers.HandleGet)
	r.Put("/api/data_views/data_view/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/data_views/data_view/{id}", p.handlers.HandleDelete)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

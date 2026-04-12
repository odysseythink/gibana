package spaces

import (
	"context"
	"log/slog"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wraps the spaces Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "spaces" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	p.svc = NewService(store)
	if err := p.svc.EnsureDefault(); err != nil {
		slog.Warn("Failed to ensure default space", "error", err)
	}
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/spaces/space", p.handlers.HandleList)
	r.Post("/api/spaces/space", p.handlers.HandleCreate)
	r.Get("/api/spaces/space/{id}", p.handlers.HandleGet)
	r.Put("/api/spaces/space/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/spaces/space/{id}", p.handlers.HandleDelete)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

// Service returns the underlying spaces Service for dependent plugins.
func (p *Plugin) Service() *Service { return p.svc }

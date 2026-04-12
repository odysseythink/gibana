package cases

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wraps the cases Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "cases" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	p.svc = NewService(store)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/cases", p.handlers.HandleList)
	r.Post("/api/cases", p.handlers.HandleCreate)
	r.Get("/api/cases/{id}", p.handlers.HandleGet)
	r.Put("/api/cases/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/cases/{id}", p.handlers.HandleDelete)
	r.Get("/api/cases/{id}/comments", p.handlers.HandleListComments)
	r.Post("/api/cases/{id}/comments", p.handlers.HandleAddComment)
	r.Delete("/api/cases/comments/{commentId}", p.handlers.HandleDeleteComment)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

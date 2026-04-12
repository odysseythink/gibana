package indexmgmt

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the index management Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "index_management" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/index_management/indices", p.handlers.HandleListIndices)
	r.Post("/api/index_management/indices", p.handlers.HandleCreateIndex)
	r.Get("/api/index_management/indices/{name}", p.handlers.HandleGetIndex)
	r.Delete("/api/index_management/indices/{name}", p.handlers.HandleDeleteIndex)
	r.Get("/api/index_management/templates", p.handlers.HandleListTemplates)
	r.Put("/api/index_management/templates/{name}", p.handlers.HandlePutTemplate)
	r.Delete("/api/index_management/templates/{name}", p.handlers.HandleDeleteTemplate)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

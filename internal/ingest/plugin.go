package ingest

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the ingest pipeline Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "ingest_pipelines" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/ingest_pipelines", p.handlers.HandleListPipelines)
	r.Put("/api/ingest_pipelines/{name}", p.handlers.HandlePutPipeline)
	r.Delete("/api/ingest_pipelines/{name}", p.handlers.HandleDeletePipeline)
	r.Post("/api/ingest_pipelines/_simulate", p.handlers.HandleSimulate)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

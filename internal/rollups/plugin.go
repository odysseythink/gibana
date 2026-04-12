package rollups

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the Rollups Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "rollups" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/rollup/jobs", p.handlers.HandleListJobs)
	r.Put("/api/rollup/jobs/{id}", p.handlers.HandlePutJob)
	r.Delete("/api/rollup/jobs/{id}", p.handlers.HandleDeleteJob)
	r.Post("/api/rollup/jobs/{id}/_start", p.handlers.HandleStartJob)
	r.Post("/api/rollup/jobs/{id}/_stop", p.handlers.HandleStopJob)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

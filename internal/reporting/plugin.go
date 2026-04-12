// internal/reporting/plugin.go
package reporting

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the reporting service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "reporting" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Post("/api/reporting/generate", p.handlers.HandleGenerate)
	r.Get("/api/reporting/jobs", p.handlers.HandleListJobs)
	r.Get("/api/reporting/jobs/{id}/download", p.handlers.HandleDownload)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

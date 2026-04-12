// internal/apm/plugin.go
package apm

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the APM service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "apm" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/apm/services", p.handlers.HandleListServices)
	r.Get("/api/apm/services/{name}/transactions", p.handlers.HandleListTransactions)
	r.Get("/api/apm/services/{name}/errors", p.handlers.HandleListErrors)
	r.Get("/api/apm/traces/{traceId}", p.handlers.HandleGetTrace)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

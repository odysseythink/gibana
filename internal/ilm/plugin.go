package ilm

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the ILM Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "ilm" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/index_lifecycle_management/policies", p.handlers.HandleListPolicies)
	r.Put("/api/index_lifecycle_management/policies/{name}", p.handlers.HandlePutPolicy)
	r.Delete("/api/index_lifecycle_management/policies/{name}", p.handlers.HandleDeletePolicy)
	r.Get("/api/index_lifecycle_management/policies/{name}/status", p.handlers.HandlePolicyStatus)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

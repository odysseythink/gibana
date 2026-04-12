package stackmgmt

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the stack management Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "stack_management" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/security/users", p.handlers.HandleListUsers)
	r.Put("/api/security/users/{username}", p.handlers.HandlePutUser)
	r.Delete("/api/security/users/{username}", p.handlers.HandleDeleteUser)
	r.Get("/api/security/roles", p.handlers.HandleListRoles)
	r.Get("/api/monitoring/cluster_health", p.handlers.HandleClusterHealth)
	r.Get("/api/monitoring/nodes", p.handlers.HandleListNodes)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

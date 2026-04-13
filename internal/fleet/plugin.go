// internal/fleet/plugin.go
package fleet

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wires the Fleet service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "fleet" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	store := savedobj.NewStore(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass, store)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/fleet/agents", p.handlers.HandleListAgents)
	r.Get("/api/fleet/agent_policies", p.handlers.HandleListAgentPolicies)
	r.Post("/api/fleet/agent_policies", p.handlers.HandleCreateAgentPolicy)
	r.Get("/api/fleet/enrollment_api_keys", p.handlers.HandleListEnrollmentKeys)
	r.Post("/api/fleet/enrollment_api_keys", p.handlers.HandleCreateEnrollmentKey)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

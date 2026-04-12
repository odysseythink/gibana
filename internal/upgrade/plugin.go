// internal/upgrade/plugin.go
package upgrade

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the upgrade assistant service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "upgrade" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	ctx.Router.Get("/api/upgrade_assistant/status", p.handlers.HandleGetStatus)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

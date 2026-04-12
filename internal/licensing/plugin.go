// internal/licensing/plugin.go
package licensing

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the licensing service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "licensing" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	ctx.Router.Get("/api/licensing/info", p.handlers.HandleGetInfo)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

package proxy

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the ES Proxy as a plugin.
type Plugin struct {
	proxy *Proxy
}

func (p *Plugin) ID() string           { return "es_proxy" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.proxy = New(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)

	r := ctx.Router
	r.Post("/internal/search/es", p.proxy.HandleSearch)
	r.Post("/internal/search/es/field_caps", p.proxy.HandleFieldCaps)
	r.Post("/api/console/proxy", p.proxy.HandleConsole)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

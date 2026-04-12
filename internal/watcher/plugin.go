// internal/watcher/plugin.go
package watcher

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the Watcher handlers into the plugin registry.
type Plugin struct {
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "watcher" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.handlers = NewHandlers(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)

	r := ctx.Router
	r.Get("/api/watcher/watches", p.handlers.HandleList)
	r.Put("/api/watcher/watches/{id}", p.handlers.HandlePut)
	r.Delete("/api/watcher/watches/{id}", p.handlers.HandleDelete)
	r.Get("/api/watcher/watches/{id}/history", p.handlers.HandleHistory)
	r.Post("/api/watcher/watches/{id}/_execute", p.handlers.HandleExecute)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

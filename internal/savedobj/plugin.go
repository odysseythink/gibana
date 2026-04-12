package savedobj

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the savedobj Store and Handlers as a plugin.
type Plugin struct {
	store    *Store
	handlers *Handlers
}

func (p *Plugin) ID() string           { return "saved_objects" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.store = NewStore(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.store)

	r := ctx.Router
	r.Get("/api/saved_objects/_find", p.handlers.HandleFind)
	r.Post("/api/saved_objects/_import", p.handlers.HandleImport)
	r.Post("/api/saved_objects/_export", p.handlers.HandleExport)
	r.Post("/api/saved_objects/{type}", p.handlers.HandleCreate)
	r.Get("/api/saved_objects/{type}/{id}", p.handlers.HandleGet)
	r.Put("/api/saved_objects/{type}/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/saved_objects/{type}/{id}", p.handlers.HandleDelete)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

// Store returns the underlying saved-object store so dependent plugins can use it.
func (p *Plugin) Store() *Store { return p.store }

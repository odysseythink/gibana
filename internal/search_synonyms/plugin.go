// internal/search_synonyms/plugin.go
package search_synonyms

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires up the Search Synonyms proxy endpoints.
type Plugin struct {
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "search_synonyms" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.handlers = NewHandlers(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)

	r := ctx.Router
	r.Get("/api/search/synonyms", p.handlers.HandleListSets)
	r.Get("/api/search/synonyms/{set_id}", p.handlers.HandleGetSet)
	r.Put("/api/search/synonyms/{set_id}", p.handlers.HandlePutSet)
	r.Delete("/api/search/synonyms/{set_id}", p.handlers.HandleDeleteSet)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

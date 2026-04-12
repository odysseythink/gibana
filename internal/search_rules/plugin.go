// internal/search_rules/plugin.go
package search_rules

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires up the Search Query Rules proxy endpoints.
type Plugin struct {
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "search_rules" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.handlers = NewHandlers(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)

	r := ctx.Router
	r.Get("/api/search/query_rules", p.handlers.HandleListRulesets)
	r.Get("/api/search/query_rules/{ruleset_id}", p.handlers.HandleGetRuleset)
	r.Put("/api/search/query_rules/{ruleset_id}", p.handlers.HandlePutRuleset)
	r.Delete("/api/search/query_rules/{ruleset_id}", p.handlers.HandleDeleteRuleset)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

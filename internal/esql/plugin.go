// internal/esql/plugin.go
package esql

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// ESQLPlugin registers the ES|QL query proxy routes.
type ESQLPlugin struct{}

func (p *ESQLPlugin) ID() string             { return "esql" }
func (p *ESQLPlugin) Dependencies() []string { return nil }

func (p *ESQLPlugin) Setup(ctx pluginpkg.SetupContext) error {
	ctx.Router.Post("/internal/esql", NewQueryHandler(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass))
	ctx.Router.Get("/internal/esql/sources", NewSourcesHandler(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass))
	return nil
}

func (p *ESQLPlugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *ESQLPlugin) Stop(_ context.Context) error         { return nil }

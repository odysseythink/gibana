package status

import (
	"context"
	"net/http"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the status handler as a plugin.
// The status route is public (no auth) so it is NOT registered on ctx.Router here.
// Instead, the handler is exposed via Handler() for the server/router to mount
// on the public router directly.
type Plugin struct {
	handler http.HandlerFunc
}

func (p *Plugin) ID() string           { return "status" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.handler = NewHandler(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	// Do NOT register on ctx.Router — status is public and must be mounted
	// on the top-level (pre-auth) router by the server.
	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

// Handler returns the http.HandlerFunc for GET /api/status.
func (p *Plugin) Handler() http.HandlerFunc { return p.handler }

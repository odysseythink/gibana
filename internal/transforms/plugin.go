package transforms

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the Transforms Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "transforms" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/transform/transforms", p.handlers.HandleListTransforms)
	r.Put("/api/transform/transforms/{id}", p.handlers.HandlePutTransform)
	r.Delete("/api/transform/transforms/{id}", p.handlers.HandleDeleteTransform)
	r.Post("/api/transform/transforms/{id}/_start", p.handlers.HandleStartTransform)
	r.Post("/api/transform/transforms/{id}/_stop", p.handlers.HandleStopTransform)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

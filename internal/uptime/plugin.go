package uptime

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spaces"
)

// Plugin wraps the uptime Service, Scheduler, and Handlers as a plugin.
type Plugin struct {
	svc       *Service
	scheduler *Scheduler
	handlers  *Handlers
}

func (p *Plugin) ID() string           { return "uptime" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects", "spaces"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	spPlugin := ctx.PluginAPIs["spaces"].(*spaces.Plugin)
	spacesSvc := spPlugin.Service()

	p.svc = NewService(store)
	p.scheduler = NewScheduler(store, p.svc, spacesSvc, ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc, p.scheduler)

	r := ctx.Router
	r.Get("/api/uptime/monitors", p.handlers.HandleList)
	r.Post("/api/uptime/monitors", p.handlers.HandleCreate)
	r.Get("/api/uptime/monitors/{id}", p.handlers.HandleGet)
	r.Put("/api/uptime/monitors/{id}", p.handlers.HandleUpdate)
	r.Delete("/api/uptime/monitors/{id}", p.handlers.HandleDelete)
	r.Post("/api/uptime/monitors/{id}/_run", p.handlers.HandleRunNow)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error {
	p.scheduler.Start(context.Background())
	return nil
}

func (p *Plugin) Stop(_ context.Context) error {
	p.scheduler.Stop()
	return nil
}

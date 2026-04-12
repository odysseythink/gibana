package snapshot

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the snapshot/restore Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "snapshot_restore" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/snapshot_restore/repositories", p.handlers.HandleListRepositories)
	r.Put("/api/snapshot_restore/repositories/{name}", p.handlers.HandlePutRepository)
	r.Delete("/api/snapshot_restore/repositories/{name}", p.handlers.HandleDeleteRepository)
	r.Get("/api/snapshot_restore/snapshots", p.handlers.HandleListSnapshots)
	r.Post("/api/snapshot_restore/snapshots", p.handlers.HandleCreateSnapshot)
	r.Post("/api/snapshot_restore/restore", p.handlers.HandleRestoreSnapshot)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

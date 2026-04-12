package ccr

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps the CCR Service and Handlers as a plugin.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "cross_cluster_replication" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/cross_cluster_replication/follower_indices", p.handlers.HandleListFollowerIndices)
	r.Put("/api/cross_cluster_replication/follower_indices/{name}", p.handlers.HandleCreateFollowerIndex)
	r.Post("/api/cross_cluster_replication/follower_indices/{name}/pause", p.handlers.HandlePauseFollowerIndex)
	r.Post("/api/cross_cluster_replication/follower_indices/{name}/resume", p.handlers.HandleResumeFollowerIndex)
	r.Get("/api/cross_cluster_replication/auto_follow_patterns", p.handlers.HandleListAutoFollowPatterns)
	r.Put("/api/cross_cluster_replication/auto_follow_patterns/{name}", p.handlers.HandlePutAutoFollowPattern)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

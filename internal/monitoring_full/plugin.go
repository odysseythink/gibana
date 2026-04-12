// internal/monitoring_full/plugin.go
package monitoring_full

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the monitoring service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "monitoring_full" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/monitoring/v1/clusters", p.handlers.HandleListClusters)
	r.Get("/api/monitoring/v1/clusters/{id}/elasticsearch/nodes", p.handlers.HandleListESNodes)
	r.Get("/api/monitoring/v1/clusters/{id}/kibana/instances", p.handlers.HandleListKibanaInstances)
	r.Get("/api/monitoring/v1/clusters/{id}/logstash/nodes", p.handlers.HandleListLogstashNodes)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

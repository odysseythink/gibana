// internal/ml/plugin.go
package ml

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wires the ML service + handlers into the plugin registry.
type Plugin struct {
	svc      *Service
	handlers *Handlers
}

func (p *Plugin) ID() string             { return "ml" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	p.svc = NewService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.handlers = NewHandlers(p.svc)

	r := ctx.Router
	r.Get("/api/ml/anomaly_detectors", p.handlers.HandleListAnomalyDetectors)
	r.Put("/api/ml/anomaly_detectors/{id}", p.handlers.HandleCreateAnomalyDetector)
	r.Post("/api/ml/anomaly_detectors/{id}/_open", p.handlers.HandleOpenAnomalyDetector)
	r.Post("/api/ml/anomaly_detectors/{id}/_close", p.handlers.HandleCloseAnomalyDetector)
	r.Get("/api/ml/data_frame/analytics", p.handlers.HandleListDataFrameAnalytics)
	r.Put("/api/ml/data_frame/analytics/{id}", p.handlers.HandleCreateDataFrameAnalytics)
	r.Get("/api/ml/trained_models", p.handlers.HandleListTrainedModels)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

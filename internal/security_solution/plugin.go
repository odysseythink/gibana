// internal/security_solution/plugin.go
package security_solution

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Plugin wires up the Security Solution detection engine, signals, and timelines.
type Plugin struct {
	detection *DetectionService
	signals   *SignalsService
	timelines *TimelineService
	handlers  *Handlers
}

func (p *Plugin) ID() string             { return "security_solution" }
func (p *Plugin) Dependencies() []string { return []string{"saved_objects"} }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	soPlugin := ctx.PluginAPIs["saved_objects"].(*savedobj.Plugin)
	store := soPlugin.Store()

	p.detection = NewDetectionService(store)
	p.signals = NewSignalsService(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass)
	p.timelines = NewTimelineService(store)
	p.handlers = NewHandlers(p.detection, p.signals, p.timelines)

	r := ctx.Router

	// Detection engine rules
	r.Get("/api/detection_engine/rules", p.handlers.HandleListRules)
	r.Post("/api/detection_engine/rules", p.handlers.HandleCreateRule)
	r.Get("/api/detection_engine/rules/{id}", p.handlers.HandleGetRule)
	r.Put("/api/detection_engine/rules/{id}", p.handlers.HandleUpdateRule)
	r.Delete("/api/detection_engine/rules/{id}", p.handlers.HandleDeleteRule)
	r.Post("/api/detection_engine/rules/{id}/_enable", p.handlers.HandleEnableRule)
	r.Post("/api/detection_engine/rules/{id}/_disable", p.handlers.HandleDisableRule)

	// Signals (alerts from triggered rules)
	r.Get("/api/detection_engine/signals", p.handlers.HandleListSignals)
	r.Post("/api/detection_engine/signals/status", p.handlers.HandleUpdateSignalStatus)

	// Timelines
	r.Get("/api/timeline", p.handlers.HandleListTimelines)
	r.Post("/api/timeline", p.handlers.HandleCreateTimeline)
	r.Get("/api/timeline/{id}", p.handlers.HandleGetTimeline)
	r.Put("/api/timeline/{id}", p.handlers.HandleUpdateTimeline)
	r.Delete("/api/timeline/{id}", p.handlers.HandleDeleteTimeline)

	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

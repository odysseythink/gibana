// internal/stackalerts/plugin.go
package stackalerts

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin registers built-in stack alert rule types with the registry.
type Plugin struct{}

func (p *Plugin) ID() string             { return "stack_alerts" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	RegisterRuleType(indexThresholdRuleType(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass))
	RegisterRuleType(esQueryRuleType(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass))
	RegisterRuleType(geoContainmentRuleType(ctx.ESURL, ctx.ESClient, ctx.ESUser, ctx.ESPass))
	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

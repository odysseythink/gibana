// internal/connectors/plugin.go
package connectors

import (
	"context"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin registers all built-in stack connector types.
type Plugin struct{}

func (p *Plugin) ID() string             { return "stack_connectors" }
func (p *Plugin) Dependencies() []string { return []string{"actions"} }

func (p *Plugin) Setup(_ pluginpkg.SetupContext) error {
	RegisterAll()
	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

package data

import (
	"context"
	"fmt"
	"net/http"

	"github.com/odysseythink/gibana/internal/expressions"
	"github.com/odysseythink/gibana/internal/plugin"
)

// DataPlugin registers backend expression functions for the data plugin.
// It registers esaggs, esdocs, and kibana_context into the provided
// FunctionRegistry during Setup.
type DataPlugin struct {
	funcRegistry *expressions.FunctionRegistry
	esURL        string
	client       *http.Client
	esUser       string
	esPass       string
}

// NewPlugin creates a new DataPlugin bound to the given FunctionRegistry.
func NewPlugin(funcRegistry *expressions.FunctionRegistry) *DataPlugin {
	return &DataPlugin{
		funcRegistry: funcRegistry,
	}
}

// ID implements plugin.Plugin.
func (p *DataPlugin) ID() string { return "data" }

// Dependencies implements plugin.Plugin.
func (p *DataPlugin) Dependencies() []string { return nil }

// Setup registers the esaggs, esdocs, and kibana_context expression functions.
// It reads ES connection details from the SetupContext.
func (p *DataPlugin) Setup(ctx plugin.SetupContext) error {
	p.esURL = ctx.ESURL
	p.client = ctx.ESClient
	if p.client == nil {
		p.client = http.DefaultClient
	}
	p.esUser = ctx.ESUser
	p.esPass = ctx.ESPass

	if p.esURL == "" {
		return fmt.Errorf("data plugin: ESURL is required")
	}

	p.funcRegistry.Register(NewEsaggsFunction(p.esURL, p.client, p.esUser, p.esPass))
	p.funcRegistry.Register(NewEsdocsFunction(p.esURL, p.client, p.esUser, p.esPass))
	p.funcRegistry.Register(NewKibanaContextFunction())

	return nil
}

// Start implements plugin.Plugin. No background work needed.
func (p *DataPlugin) Start(_ plugin.StartContext) error { return nil }

// Stop implements plugin.Plugin. No cleanup needed.
func (p *DataPlugin) Stop(_ context.Context) error { return nil }

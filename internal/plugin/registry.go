package plugin

import (
	"context"
	"fmt"
)

// Registry holds all registered plugins and manages their lifecycle.
type Registry struct {
	plugins map[string]Plugin
	order   []string // registration order, used as the base for resolution
}

// NewRegistry creates an empty Registry.
func NewRegistry() *Registry {
	return &Registry{
		plugins: make(map[string]Plugin),
	}
}

// Register adds a plugin to the registry. It panics if a plugin with the
// same ID has already been registered.
func (r *Registry) Register(p Plugin) {
	id := p.ID()
	if _, exists := r.plugins[id]; exists {
		panic(fmt.Sprintf("plugin %q already registered", id))
	}
	r.plugins[id] = p
	r.order = append(r.order, id)
}

// Setup resolves the dependency graph, then calls Plugin.Setup on each
// plugin in dependency order. After each successful Setup call the plugin's
// ID is added to ctx.PluginAPIs so that later plugins may access it.
// If ctx.PluginAPIs is nil it is initialised automatically.
func (r *Registry) Setup(ctx SetupContext) error {
	if ctx.PluginAPIs == nil {
		ctx.PluginAPIs = make(map[string]interface{})
	}

	sorted, err := r.resolve()
	if err != nil {
		return err
	}

	for _, id := range sorted {
		p := r.plugins[id]
		if err := p.Setup(ctx); err != nil {
			return fmt.Errorf("plugin %q setup: %w", id, err)
		}
		ctx.PluginAPIs[id] = p
	}
	return nil
}

// Start calls Plugin.Start on each plugin in the same dependency order that
// Setup used. If ctx.PluginAPIs is nil it is initialised automatically.
func (r *Registry) Start(ctx StartContext) error {
	if ctx.PluginAPIs == nil {
		ctx.PluginAPIs = make(map[string]interface{})
	}

	sorted, err := r.resolve()
	if err != nil {
		return err
	}

	for _, id := range sorted {
		p := r.plugins[id]
		if err := p.Start(ctx); err != nil {
			return fmt.Errorf("plugin %q start: %w", id, err)
		}
	}
	return nil
}

// Stop calls Plugin.Stop on each plugin in reverse dependency order
// (dependents before dependencies). Errors are logged but do not abort the
// remaining stops.
func (r *Registry) Stop(ctx context.Context) {
	sorted, err := r.resolve()
	if err != nil {
		// If resolve fails we fall back to reverse-registration order.
		sorted = make([]string, len(r.order))
		copy(sorted, r.order)
	}

	// Reverse the slice so dependents are stopped before their dependencies.
	for i, j := 0, len(sorted)-1; i < j; i, j = i+1, j-1 {
		sorted[i], sorted[j] = sorted[j], sorted[i]
	}

	for _, id := range sorted {
		p := r.plugins[id]
		_ = p.Stop(ctx) // best-effort; ignore error
	}
}

// Get returns the Plugin with the given id, or nil if it is not registered.
func (r *Registry) Get(id string) Plugin {
	return r.plugins[id]
}

// IDs returns all registered plugin IDs in registration order.
func (r *Registry) IDs() []string {
	ids := make([]string, len(r.order))
	copy(ids, r.order)
	return ids
}

// resolve performs a topological sort of the registered plugins respecting
// declared dependencies. It returns an error if any dependency is missing or
// if a cycle is detected.
func (r *Registry) resolve() ([]string, error) {
	// Validate that all declared dependencies exist.
	for id, p := range r.plugins {
		for _, dep := range p.Dependencies() {
			if _, ok := r.plugins[dep]; !ok {
				return nil, fmt.Errorf("plugin %q depends on unknown plugin %q", id, dep)
			}
		}
	}

	// Kahn's algorithm for topological sort.
	// Build adjacency list (dep → dependents) and in-degree map.
	inDegree := make(map[string]int, len(r.plugins))
	dependents := make(map[string][]string, len(r.plugins)) // dep id → list of plugins that depend on it

	for _, id := range r.order {
		if _, seen := inDegree[id]; !seen {
			inDegree[id] = 0
		}
		for _, dep := range r.plugins[id].Dependencies() {
			inDegree[id]++
			dependents[dep] = append(dependents[dep], id)
		}
	}

	// Seed the queue with plugins that have no dependencies.
	// Use r.order to make the output deterministic.
	var queue []string
	for _, id := range r.order {
		if inDegree[id] == 0 {
			queue = append(queue, id)
		}
	}

	sorted := make([]string, 0, len(r.plugins))
	for len(queue) > 0 {
		// Pop from the front.
		cur := queue[0]
		queue = queue[1:]
		sorted = append(sorted, cur)

		// Reduce in-degree of dependents; enqueue those that reach zero.
		for _, dep := range dependents[cur] {
			inDegree[dep]--
			if inDegree[dep] == 0 {
				queue = append(queue, dep)
			}
		}
	}

	if len(sorted) != len(r.plugins) {
		return nil, fmt.Errorf("plugin dependency cycle detected")
	}

	return sorted, nil
}

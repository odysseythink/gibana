package features

import (
	"fmt"
	"sort"
	"sync"
)

// Feature describes a Gibana-style feature that can be registered in the registry.
type Feature struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Category   string   `json:"category"`
	Privileges []string `json:"privileges,omitempty"`
	Icon       string   `json:"icon,omitempty"`
	NavLink    bool     `json:"navLinkId,omitempty"`
}

// Registry holds registered features.
type Registry struct {
	mu       sync.RWMutex
	features map[string]Feature
}

// NewRegistry creates an empty Registry.
func NewRegistry() *Registry {
	return &Registry{
		features: make(map[string]Feature),
	}
}

// Register adds a feature to the registry. Panics if a feature with the same ID already exists.
func (r *Registry) Register(f Feature) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, exists := r.features[f.ID]; exists {
		panic(fmt.Sprintf("features: duplicate feature ID %q", f.ID))
	}
	r.features[f.ID] = f
}

// Get returns the feature with the given ID and a boolean indicating if it was found.
func (r *Registry) Get(id string) (Feature, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	f, ok := r.features[id]
	return f, ok
}

// GetAll returns all registered features sorted by ID for deterministic ordering.
func (r *Registry) GetAll() []Feature {
	r.mu.RLock()
	defer r.mu.RUnlock()
	result := make([]Feature, 0, len(r.features))
	for _, f := range r.features {
		result = append(result, f)
	}
	sort.Slice(result, func(i, j int) bool {
		return result[i].ID < result[j].ID
	})
	return result
}

// IsDisabled reports whether featureID appears in the disabledFeatures list.
func IsDisabled(featureID string, disabledFeatures []string) bool {
	for _, id := range disabledFeatures {
		if id == featureID {
			return true
		}
	}
	return false
}

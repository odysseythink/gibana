package features

import (
	"testing"
)

func TestFeatureRegistry(t *testing.T) {
	r := NewRegistry()

	r.Register(Feature{ID: "discover", Name: "Discover", Category: "kibana"})
	r.Register(Feature{ID: "dashboard", Name: "Dashboard", Category: "kibana"})

	all := r.GetAll()
	if len(all) != 2 {
		t.Fatalf("expected 2 features, got %d", len(all))
	}

	f, ok := r.Get("discover")
	if !ok {
		t.Fatal("expected to find feature 'discover'")
	}
	if f.Name != "Discover" {
		t.Errorf("expected Name 'Discover', got %q", f.Name)
	}

	_, ok = r.Get("nonexistent")
	if ok {
		t.Error("expected false for nonexistent feature")
	}
}

func TestFeatureRegistryDuplicate(t *testing.T) {
	r := NewRegistry()
	r.Register(Feature{ID: "alerts", Name: "Alerts", Category: "kibana"})

	defer func() {
		if rec := recover(); rec == nil {
			t.Fatal("expected panic on duplicate feature ID, got none")
		}
	}()

	r.Register(Feature{ID: "alerts", Name: "Alerts Duplicate", Category: "kibana"})
}

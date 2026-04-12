package plugin_test

import (
	"context"
	"strings"
	"testing"

	"github.com/odysseythink/gibana/internal/plugin"
)

// stub is a minimal Plugin implementation for testing.
type stub struct {
	id   string
	deps []string
}

func (s *stub) ID() string                          { return s.id }
func (s *stub) Dependencies() []string              { return s.deps }
func (s *stub) Setup(_ plugin.SetupContext) error   { return nil }
func (s *stub) Start(_ plugin.StartContext) error   { return nil }
func (s *stub) Stop(_ context.Context) error        { return nil }

func newStub(id string, deps ...string) *stub {
	return &stub{id: id, deps: deps}
}

// ---- topological ordering -----------------------------------------------

// Scenario: c depends on a and b; b depends on a.
// Expected order: a, b, c.
func TestResolveTopologicalOrder(t *testing.T) {
	reg := plugin.NewRegistry()
	reg.Register(newStub("c", "a", "b"))
	reg.Register(newStub("b", "a"))
	reg.Register(newStub("a"))

	// Drive resolution indirectly via Setup (which calls resolve internally).
	err := reg.Setup(plugin.SetupContext{})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// Verify order by checking that Setup populated PluginAPIs for each plugin.
	// We do a fresh Setup with a spy SetupContext to observe call order.
	var callOrder []string
	reg2 := plugin.NewRegistry()
	for _, id := range []string{"c", "b", "a"} {
		id := id // capture
		reg2.Register(&orderedStub{id: id, deps: map[string][]string{
			"c": {"a", "b"},
			"b": {"a"},
			"a": {},
		}[id], onSetup: func() { callOrder = append(callOrder, id) }})
	}

	if err := reg2.Setup(plugin.SetupContext{}); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(callOrder) != 3 {
		t.Fatalf("expected 3 setup calls, got %d", len(callOrder))
	}
	// a must come before b and c; b must come before c.
	pos := func(id string) int {
		for i, v := range callOrder {
			if v == id {
				return i
			}
		}
		return -1
	}
	if pos("a") >= pos("b") {
		t.Errorf("expected a before b, got order %v", callOrder)
	}
	if pos("b") >= pos("c") {
		t.Errorf("expected b before c, got order %v", callOrder)
	}
	if pos("a") >= pos("c") {
		t.Errorf("expected a before c, got order %v", callOrder)
	}
}

// ---- cycle detection -----------------------------------------------------

func TestResolveCycleDetected(t *testing.T) {
	reg := plugin.NewRegistry()
	reg.Register(newStub("a", "b"))
	reg.Register(newStub("b", "a"))

	err := reg.Setup(plugin.SetupContext{})
	if err == nil {
		t.Fatal("expected cycle error, got nil")
	}
	if !strings.Contains(err.Error(), "cycle") {
		t.Errorf("expected error to mention cycle, got: %v", err)
	}
}

// ---- missing dependency --------------------------------------------------

func TestResolveMissingDependency(t *testing.T) {
	reg := plugin.NewRegistry()
	reg.Register(newStub("a", "nonexistent"))

	err := reg.Setup(plugin.SetupContext{})
	if err == nil {
		t.Fatal("expected missing-dep error, got nil")
	}
	if !strings.Contains(err.Error(), "nonexistent") {
		t.Errorf("expected error to mention missing dep name, got: %v", err)
	}
}

// ---- duplicate ID panics -------------------------------------------------

func TestRegisterDuplicatePanics(t *testing.T) {
	reg := plugin.NewRegistry()
	reg.Register(newStub("a"))

	defer func() {
		if r := recover(); r == nil {
			t.Error("expected panic on duplicate registration, got none")
		}
	}()
	reg.Register(newStub("a")) // should panic
}

// ---- PluginAPIs populated after each Setup call --------------------------

func TestSetupPopulatesPluginAPIs(t *testing.T) {
	var capturedAPIs map[string]interface{}

	reg := plugin.NewRegistry()
	reg.Register(newStub("a"))
	reg.Register(&spyPlugin{
		id:   "b",
		deps: []string{"a"},
		onSetup: func(ctx plugin.SetupContext) {
			// Take a snapshot of the map at the time b is set up.
			capturedAPIs = make(map[string]interface{}, len(ctx.PluginAPIs))
			for k, v := range ctx.PluginAPIs {
				capturedAPIs[k] = v
			}
		},
	})

	if err := reg.Setup(plugin.SetupContext{}); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if _, ok := capturedAPIs["a"]; !ok {
		t.Error("expected plugin 'a' to be present in PluginAPIs when 'b' is set up")
	}
}

// ---- Get and IDs ---------------------------------------------------------

func TestGetAndIDs(t *testing.T) {
	reg := plugin.NewRegistry()
	pa := newStub("a")
	pb := newStub("b")
	reg.Register(pa)
	reg.Register(pb)

	if got := reg.Get("a"); got != pa {
		t.Errorf("Get(a): want %v, got %v", pa, got)
	}
	if got := reg.Get("b"); got != pb {
		t.Errorf("Get(b): want %v, got %v", pb, got)
	}
	if got := reg.Get("missing"); got != nil {
		t.Errorf("Get(missing): want nil, got %v", got)
	}

	ids := reg.IDs()
	if len(ids) != 2 || ids[0] != "a" || ids[1] != "b" {
		t.Errorf("IDs(): want [a b], got %v", ids)
	}
}

// ---- Stop in reverse order -----------------------------------------------

func TestStopReverseOrder(t *testing.T) {
	var stopOrder []string

	reg := plugin.NewRegistry()
	for _, id := range []string{"a", "b", "c"} {
		id := id
		deps := map[string][]string{"a": {}, "b": {"a"}, "c": {"b"}}[id]
		reg.Register(&orderedStub{
			id:   id,
			deps: deps,
			onStop: func() { stopOrder = append(stopOrder, id) },
		})
	}

	if err := reg.Setup(plugin.SetupContext{}); err != nil {
		t.Fatalf("setup: %v", err)
	}
	reg.Stop(context.Background())

	if len(stopOrder) != 3 {
		t.Fatalf("expected 3 stop calls, got %d", len(stopOrder))
	}
	// Stop order should be reverse of setup order: c, b, a.
	if stopOrder[0] != "c" || stopOrder[1] != "b" || stopOrder[2] != "a" {
		t.Errorf("expected stop order [c b a], got %v", stopOrder)
	}
}

// ---- helper stubs --------------------------------------------------------

// orderedStub records setup/stop calls.
type orderedStub struct {
	id      string
	deps    []string
	onSetup func()
	onStop  func()
}

func (o *orderedStub) ID() string             { return o.id }
func (o *orderedStub) Dependencies() []string { return o.deps }
func (o *orderedStub) Setup(_ plugin.SetupContext) error {
	if o.onSetup != nil {
		o.onSetup()
	}
	return nil
}
func (o *orderedStub) Start(_ plugin.StartContext) error { return nil }
func (o *orderedStub) Stop(_ context.Context) error {
	if o.onStop != nil {
		o.onStop()
	}
	return nil
}

// spyPlugin captures the SetupContext at setup time.
type spyPlugin struct {
	id      string
	deps    []string
	onSetup func(plugin.SetupContext)
}

func (s *spyPlugin) ID() string             { return s.id }
func (s *spyPlugin) Dependencies() []string { return s.deps }
func (s *spyPlugin) Setup(ctx plugin.SetupContext) error {
	if s.onSetup != nil {
		s.onSetup(ctx)
	}
	return nil
}
func (s *spyPlugin) Start(_ plugin.StartContext) error { return nil }
func (s *spyPlugin) Stop(_ context.Context) error      { return nil }

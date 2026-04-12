// internal/stackalerts/stackalerts_test.go
package stackalerts

import (
	"net/http"
	"testing"

	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

func TestRegisterAndGetRuleType(t *testing.T) {
	rt := &RuleType{
		ID:   "test-rule-type",
		Name: "Test Rule Type",
		Execute: func(params map[string]interface{}) (bool, string, error) {
			return false, "ok", nil
		},
	}
	RegisterRuleType(rt)

	got, ok := GetRuleType("test-rule-type")
	if !ok {
		t.Fatal("expected to find registered rule type")
	}
	if got.Name != "Test Rule Type" {
		t.Errorf("expected name %q, got %q", "Test Rule Type", got.Name)
	}
}

func TestListRuleTypes(t *testing.T) {
	RegisterRuleType(&RuleType{
		ID:   "list-test-rt",
		Name: "List Test RT",
		Execute: func(params map[string]interface{}) (bool, string, error) {
			return false, "", nil
		},
	})
	types := ListRuleTypes()
	if len(types) == 0 {
		t.Error("expected at least one rule type")
	}
}

func TestPluginSetup(t *testing.T) {
	p := &Plugin{}
	ctx := pluginpkg.SetupContext{
		ESClient: &http.Client{},
		ESURL:    "http://localhost:9200",
	}
	if err := p.Setup(ctx); err != nil {
		t.Fatalf("plugin setup error: %v", err)
	}
	expected := []string{".index-threshold", ".es-query", ".geo-containment"}
	for _, id := range expected {
		if _, ok := GetRuleType(id); !ok {
			t.Errorf("expected rule type %q to be registered after setup", id)
		}
	}
}

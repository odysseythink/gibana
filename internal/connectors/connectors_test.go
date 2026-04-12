// internal/connectors/connectors_test.go
package connectors

import (
	"testing"

	"github.com/odysseythink/gibana/internal/actions"
)

func TestRegisterAll(t *testing.T) {
	RegisterAll()

	expected := []string{".server-log", ".slack", ".webhook", ".email", ".pagerduty", ".jira", ".servicenow"}
	for _, id := range expected {
		at, err := actions.GetType(id)
		if err != nil {
			t.Errorf("expected connector type %q to be registered, got error: %v", id, err)
			continue
		}
		if at.Name == "" {
			t.Errorf("connector type %q has empty name", id)
		}
	}
}

func TestServerLogExecute(t *testing.T) {
	at := serverLogType()
	result, err := at.Execute(
		nil,
		nil,
		map[string]interface{}{"level": "info", "message": "test log message"},
	)
	if err != nil {
		t.Fatalf("server log execute error: %v", err)
	}
	if logged, ok := result["logged"].(bool); !ok || !logged {
		t.Error("expected logged=true in result")
	}
}

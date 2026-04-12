// internal/actions/handlers_test.go
package actions

import (
	"testing"
)

func TestRegisterAndGetType(t *testing.T) {
	at := &ActionType{
		ID:   "test-type",
		Name: "Test Type",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			return map[string]interface{}{"ok": true}, nil
		},
	}
	RegisterType(at)

	got, err := GetType("test-type")
	if err != nil {
		t.Fatalf("GetType error: %v", err)
	}
	if got.Name != "Test Type" {
		t.Errorf("expected name %q, got %q", "Test Type", got.Name)
	}
}

func TestGetTypeUnknown(t *testing.T) {
	_, err := GetType("non-existent-type-12345")
	if err == nil {
		t.Error("expected error for unknown type, got nil")
	}
}

func TestListTypes(t *testing.T) {
	RegisterType(&ActionType{
		ID:   "list-test-type",
		Name: "List Test Type",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			return nil, nil
		},
	})
	types := ListTypes()
	if len(types) == 0 {
		t.Error("expected at least one registered type")
	}
}

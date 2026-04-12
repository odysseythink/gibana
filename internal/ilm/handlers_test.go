package ilm

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	policies := map[string]map[string]interface{}{
		"my-policy": {
			"policy": map[string]interface{}{
				"phases": map[string]interface{}{
					"hot": map[string]interface{}{
						"actions": map[string]interface{}{},
					},
				},
			},
			"version": float64(1),
		},
	}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_ilm/policy":
			// Return all policies
			result := map[string]interface{}{}
			for name, p := range policies {
				result[name] = p
			}
			json.NewEncoder(w).Encode(result)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_ilm/policy/"):
			name := strings.TrimPrefix(r.URL.Path, "/_ilm/policy/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			policies[name] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_ilm/policy/"):
			name := strings.TrimPrefix(r.URL.Path, "/_ilm/policy/")
			delete(policies, name)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodGet && strings.HasSuffix(r.URL.Path, "/_ilm/explain"):
			index := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/"), "/_ilm/explain")
			json.NewEncoder(w).Encode(map[string]interface{}{
				"indices": map[string]interface{}{
					index: map[string]interface{}{
						"index":          index,
						"managed":        true,
						"policy":         "my-policy",
						"lifecycle_date": "2024-01-01T00:00:00.000Z",
						"phase":          "hot",
						"action":         "rollover",
						"step":           "check-rollover-ready",
					},
				},
			})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListPolicies(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	policies, err := svc.ListPolicies()
	if err != nil {
		t.Fatalf("list policies error: %v", err)
	}
	if len(policies) != 1 {
		t.Errorf("expected 1 policy, got %d", len(policies))
	}
	if policies[0].Name != "my-policy" {
		t.Errorf("expected policy name 'my-policy', got '%s'", policies[0].Name)
	}
}

func TestPutAndDeletePolicy(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	body := map[string]interface{}{
		"policy": map[string]interface{}{
			"phases": map[string]interface{}{
				"delete": map[string]interface{}{
					"min_age": "30d",
					"actions": map[string]interface{}{
						"delete": map[string]interface{}{},
					},
				},
			},
		},
	}

	err := svc.PutPolicy("new-policy", body)
	if err != nil {
		t.Fatalf("put policy error: %v", err)
	}

	policies, err := svc.ListPolicies()
	if err != nil {
		t.Fatalf("list policies error: %v", err)
	}
	if len(policies) != 2 {
		t.Errorf("expected 2 policies, got %d", len(policies))
	}

	err = svc.DeletePolicy("new-policy")
	if err != nil {
		t.Fatalf("delete policy error: %v", err)
	}

	policies, err = svc.ListPolicies()
	if err != nil {
		t.Fatalf("list policies error: %v", err)
	}
	if len(policies) != 1 {
		t.Errorf("expected 1 policy after delete, got %d", len(policies))
	}
}

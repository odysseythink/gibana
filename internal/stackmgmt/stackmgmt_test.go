// internal/stackmgmt/stackmgmt_test.go
package stackmgmt

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	users := map[string]map[string]interface{}{
		"admin": {
			"username":  "admin",
			"roles":     []string{"superuser"},
			"full_name": "Admin User",
			"email":     "admin@example.com",
		},
	}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_security/user":
			json.NewEncoder(w).Encode(users)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_security/user/"):
			username := strings.TrimPrefix(r.URL.Path, "/_security/user/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			body["username"] = username
			users[username] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"created": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_security/user/"):
			username := strings.TrimPrefix(r.URL.Path, "/_security/user/")
			delete(users, username)
			json.NewEncoder(w).Encode(map[string]interface{}{"found": true})

		case r.Method == http.MethodGet && r.URL.Path == "/_security/role":
			json.NewEncoder(w).Encode(map[string]interface{}{})

		case r.Method == http.MethodGet && r.URL.Path == "/_cluster/health":
			json.NewEncoder(w).Encode(map[string]interface{}{
				"cluster_name":          "test",
				"status":                "green",
				"number_of_nodes":       float64(1),
				"number_of_data_nodes":  float64(1),
				"active_primary_shards": float64(5),
				"active_shards":         float64(5),
				"unassigned_shards":     float64(0),
			})

		case r.Method == http.MethodGet && r.URL.Path == "/_cat/nodes":
			json.NewEncoder(w).Encode([]map[string]interface{}{
				{"ip": "127.0.0.1", "name": "node-1", "master": "*", "roles": "master,data"},
			})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListUsers(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	users, err := svc.ListUsers()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(users) != 1 {
		t.Errorf("expected 1 user, got %d", len(users))
	}
	if users[0].Username != "admin" {
		t.Errorf("unexpected username: %s", users[0].Username)
	}
	if len(users[0].Roles) != 1 || users[0].Roles[0] != "superuser" {
		t.Errorf("unexpected roles: %v", users[0].Roles)
	}
}

func TestCreateAndDeleteUser(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	err := svc.CreateOrUpdateUser(&CreateUserRequest{
		Username: "newuser",
		Password: "pass123",
		Roles:    []string{"user"},
	})
	if err != nil {
		t.Fatalf("create error: %v", err)
	}

	users, _ := svc.ListUsers()
	if len(users) != 2 {
		t.Errorf("expected 2 users after create, got %d", len(users))
	}

	err = svc.DeleteUser("newuser")
	if err != nil {
		t.Fatalf("delete error: %v", err)
	}

	users, _ = svc.ListUsers()
	if len(users) != 1 {
		t.Errorf("expected 1 user after delete, got %d", len(users))
	}
}

func TestClusterHealth(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	health, err := svc.ClusterHealth()
	if err != nil {
		t.Fatalf("health error: %v", err)
	}
	if health.Status != "green" {
		t.Errorf("expected green, got %s", health.Status)
	}
	if health.NumberOfNodes != 1 {
		t.Errorf("expected 1 node, got %d", health.NumberOfNodes)
	}
}

func TestListNodes(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	nodes, err := svc.ListNodes()
	if err != nil {
		t.Fatalf("nodes error: %v", err)
	}
	if len(nodes) != 1 {
		t.Errorf("expected 1 node, got %d", len(nodes))
	}
	if nodes[0].Name != "node-1" {
		t.Errorf("unexpected node name: %s", nodes[0].Name)
	}
}

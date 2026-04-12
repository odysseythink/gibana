package remoteclusters

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func setupMockES() *httptest.Server {
	clusters := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_remote/info":
			result := map[string]map[string]interface{}{}
			for name, cluster := range clusters {
				result[name] = cluster
			}
			json.NewEncoder(w).Encode(result)

		case r.Method == http.MethodPut && r.URL.Path == "/_cluster/settings":
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			// Simulate applying persistent settings
			if persistent, ok := body["persistent"].(map[string]interface{}); ok {
				if cluster, ok := persistent["cluster"].(map[string]interface{}); ok {
					if remote, ok := cluster["remote"].(map[string]interface{}); ok {
						for name, settings := range remote {
							if settings == nil {
								delete(clusters, name)
							} else if s, ok := settings.(map[string]interface{}); ok {
								clusters[name] = s
							}
						}
					}
				}
			}
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListRemoteClusters(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	// Add a cluster first
	if err := svc.PutRemoteCluster("remote-1", &RemoteCluster{
		Seeds: []string{"192.168.1.1:9300"},
	}); err != nil {
		t.Fatalf("put error: %v", err)
	}

	clusters, err := svc.ListRemoteClusters()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(clusters) != 1 {
		t.Errorf("expected 1 cluster, got %d", len(clusters))
	}
}

func TestDeleteRemoteCluster(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	if err := svc.PutRemoteCluster("to-delete", &RemoteCluster{Seeds: []string{"192.168.1.1:9300"}}); err != nil {
		t.Fatalf("put error: %v", err)
	}
	if err := svc.DeleteRemoteCluster("to-delete"); err != nil {
		t.Fatalf("delete error: %v", err)
	}

	clusters, err := svc.ListRemoteClusters()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(clusters) != 0 {
		t.Errorf("expected 0 clusters after delete, got %d", len(clusters))
	}
}

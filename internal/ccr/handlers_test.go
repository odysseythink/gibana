package ccr

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	autoFollowPatterns := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_ccr/follow_info/*":
			json.NewEncoder(w).Encode(map[string]interface{}{
				"follower_indices": []interface{}{},
			})

		case r.Method == http.MethodPut && strings.HasSuffix(r.URL.Path, "/_ccr/follow"):
			json.NewEncoder(w).Encode(map[string]interface{}{"follow_index_created": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_ccr/pause_follow"):
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_ccr/resume_follow"):
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodGet && r.URL.Path == "/_ccr/auto_follow":
			patterns := make([]interface{}, 0, len(autoFollowPatterns))
			for name, body := range autoFollowPatterns {
				patterns = append(patterns, map[string]interface{}{"name": name, "pattern": body})
			}
			json.NewEncoder(w).Encode(map[string]interface{}{"patterns": patterns})

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_ccr/auto_follow/"):
			name := strings.TrimPrefix(r.URL.Path, "/_ccr/auto_follow/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			autoFollowPatterns[name] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListFollowerIndices(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	indices, err := svc.ListFollowerIndices()
	if err != nil {
		t.Fatalf("list follower indices error: %v", err)
	}
	if len(indices) != 0 {
		t.Errorf("expected empty list, got %d", len(indices))
	}
}

func TestCreateFollowerIndex(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	err := svc.CreateFollowerIndex(&CreateFollowerRequest{
		Name:          "my-follower",
		RemoteCluster: "remote-1",
		LeaderIndex:   "leader-index",
	})
	if err != nil {
		t.Fatalf("create follower index error: %v", err)
	}
}

func TestPauseResumeFollowerIndex(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	if err := svc.PauseFollowerIndex("my-follower"); err != nil {
		t.Fatalf("pause error: %v", err)
	}
	if err := svc.ResumeFollowerIndex("my-follower"); err != nil {
		t.Fatalf("resume error: %v", err)
	}
}

func TestAutoFollowPatterns(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	err := svc.PutAutoFollowPattern("my-pattern", &AutoFollowPattern{
		Name:           "my-pattern",
		RemoteCluster:  "remote-1",
		LeaderPatterns: []string{"logs-*"},
		FollowPrefix:   "copy-{{leader_index}}",
	})
	if err != nil {
		t.Fatalf("put auto follow pattern error: %v", err)
	}

	patterns, err := svc.ListAutoFollowPatterns()
	if err != nil {
		t.Fatalf("list auto follow patterns error: %v", err)
	}
	if len(patterns) != 1 {
		t.Errorf("expected 1 pattern, got %d", len(patterns))
	}
}

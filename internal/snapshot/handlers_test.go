package snapshot

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	repos := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_snapshot":
			json.NewEncoder(w).Encode(repos)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_snapshot/"):
			parts := strings.Split(strings.TrimPrefix(r.URL.Path, "/_snapshot/"), "/")
			repoName := parts[0]
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			repos[repoName] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_snapshot/"):
			name := strings.TrimPrefix(r.URL.Path, "/_snapshot/")
			delete(repos, name)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodGet && r.URL.Path == "/_snapshot/_all":
			json.NewEncoder(w).Encode([]map[string]interface{}{})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_restore"):
			json.NewEncoder(w).Encode(map[string]interface{}{"accepted": true})

		default:
			w.WriteHeader(http.StatusNotFound)
			fmt.Fprintf(w, `{"error":"not found","path":"%s"}`, r.URL.Path)
		}
	}))
}

func TestListRepositories(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	if err := svc.PutRepository("my-repo", &Repository{
		Type:     "fs",
		Settings: map[string]interface{}{"location": "/mnt/backups"},
	}); err != nil {
		t.Fatalf("put repository error: %v", err)
	}

	repos, err := svc.ListRepositories()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(repos) != 1 {
		t.Errorf("expected 1 repo, got %d", len(repos))
	}
}

func TestDeleteRepository(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	if err := svc.PutRepository("to-delete", &Repository{Type: "fs", Settings: map[string]interface{}{}}); err != nil {
		t.Fatalf("put error: %v", err)
	}
	if err := svc.DeleteRepository("to-delete"); err != nil {
		t.Fatalf("delete error: %v", err)
	}

	repos, err := svc.ListRepositories()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(repos) != 0 {
		t.Errorf("expected 0 repos, got %d", len(repos))
	}
}

func TestListSnapshots(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	snaps, err := svc.ListSnapshots()
	if err != nil {
		t.Fatalf("list snapshots error: %v", err)
	}
	if len(snaps) != 0 {
		t.Errorf("expected empty snapshot list, got %d", len(snaps))
	}
}

func TestRestoreSnapshot(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	err := svc.RestoreSnapshot(&RestoreRequest{
		Repository: "my-repo",
		Snapshot:   "snap-1",
	})
	if err != nil {
		t.Fatalf("restore error: %v", err)
	}
}

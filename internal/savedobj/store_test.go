// internal/savedobj/store_test.go
package savedobj

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	store := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPut && r.URL.Path == "/.kibana":
			// Create index
			w.WriteHeader(http.StatusOK)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			// Index document
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			store[id] = body
			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_version":      1,
				"_seq_no":       1,
				"_primary_term": 1,
				"result":        "created",
			})

		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			// Get document
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			doc, ok := store[id]
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				json.NewEncoder(w).Encode(map[string]interface{}{"found": false})
				return
			}
			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_source":       doc,
				"found":         true,
				"_seq_no":       1,
				"_primary_term": 1,
			})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			if _, ok := store[id]; !ok {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			delete(store, id)
			json.NewEncoder(w).Encode(map[string]interface{}{"result": "deleted"})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestStoreCreateAndGet(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	s := NewStore(es.URL, es.Client(), "", "")

	obj := &SavedObject{
		Type:       "index-pattern",
		Attributes: map[string]interface{}{"title": "filebeat-*"},
	}

	created, err := s.Create("default", obj)
	if err != nil {
		t.Fatalf("create error: %v", err)
	}
	if created.ID == "" {
		t.Error("expected ID to be assigned")
	}

	got, err := s.Get("default", "index-pattern", created.ID)
	if err != nil {
		t.Fatalf("get error: %v", err)
	}
	if got.Attributes["title"] != "filebeat-*" {
		t.Errorf("unexpected title: %v", got.Attributes["title"])
	}
}

func TestStoreGetNotFound(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	s := NewStore(es.URL, es.Client(), "", "")

	_, err := s.Get("default", "index-pattern", "nonexistent")
	if err == nil {
		t.Fatal("expected error for not found")
	}
}

func TestStoreDelete(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	s := NewStore(es.URL, es.Client(), "", "")

	obj := &SavedObject{
		Type:       "config",
		Attributes: map[string]interface{}{"theme:darkMode": false},
	}
	created, _ := s.Create("default", obj)

	err := s.Delete("default", "config", created.ID)
	if err != nil {
		t.Fatalf("delete error: %v", err)
	}

	_, err = s.Get("default", "config", created.ID)
	if err == nil {
		t.Fatal("expected not found after delete")
	}
}

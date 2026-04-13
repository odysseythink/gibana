package indexmgmt

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	indices := map[string]map[string]interface{}{
		"test-a":  {"settings": map[string]interface{}{"index": map[string]interface{}{"number_of_shards": "1"}}},
		"test-b":  {"settings": map[string]interface{}{"index": map[string]interface{}{"number_of_shards": "1"}}},
		".gibana": {"settings": map[string]interface{}{"index": map[string]interface{}{"number_of_shards": "1"}}},
	}
	templates := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_cat/indices":
			rows := []map[string]interface{}{}
			for name := range indices {
				rows = append(rows, map[string]interface{}{
					"index":        name,
					"health":       "green",
					"status":       "open",
					"docs.count":   float64(0),
					"docs.deleted": float64(0),
				})
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(rows)

		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/") && !strings.HasPrefix(r.URL.Path, "/_"):
			name := strings.TrimPrefix(r.URL.Path, "/")
			if info, ok := indices[name]; ok {
				json.NewEncoder(w).Encode(map[string]map[string]interface{}{name: info})
				return
			}
			w.WriteHeader(http.StatusNotFound)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/") && !strings.HasPrefix(r.URL.Path, "/_"):
			name := strings.TrimPrefix(r.URL.Path, "/")
			indices[name] = map[string]interface{}{}
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true, "index": name})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/") && !strings.HasPrefix(r.URL.Path, "/_"):
			name := strings.TrimPrefix(r.URL.Path, "/")
			delete(indices, name)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodGet && r.URL.Path == "/_cat/templates":
			// Elastigo-compatible: _cat/templates returns list of {name, index_patterns, order}
			rows := []map[string]interface{}{}
			for name := range templates {
				rows = append(rows, map[string]interface{}{"name": name})
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(rows)

		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/_template/"):
			name := strings.TrimPrefix(r.URL.Path, "/_template/")
			if tpl, ok := templates[name]; ok {
				json.NewEncoder(w).Encode(map[string]map[string]interface{}{name: tpl})
				return
			}
			w.WriteHeader(http.StatusNotFound)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_template/"):
			name := strings.TrimPrefix(r.URL.Path, "/_template/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			templates[name] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_template/"):
			name := strings.TrimPrefix(r.URL.Path, "/_template/")
			delete(templates, name)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListIndicesHidesSystemIndices(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	indices, err := svc.ListIndices()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	for _, idx := range indices {
		if strings.HasPrefix(idx.Name, ".") {
			t.Errorf("expected .gibana to be hidden, got: %s", idx.Name)
		}
	}
	if len(indices) != 2 {
		t.Errorf("expected 2 indices (test-a, test-b), got %d", len(indices))
	}
}

func TestGetIndex(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	detail, err := svc.GetIndex("test-a")
	if err != nil {
		t.Fatalf("get error: %v", err)
	}
	if detail.Name != "test-a" {
		t.Errorf("unexpected name: %s", detail.Name)
	}
	if detail.Settings == nil {
		t.Error("expected settings to be present")
	}
}

func TestCreateAndDeleteIndex(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	err := svc.CreateIndex(&CreateIndexRequest{
		Name:     "new-idx",
		Settings: map[string]interface{}{"number_of_shards": 1},
	})
	if err != nil {
		t.Fatalf("create error: %v", err)
	}

	err = svc.DeleteIndex("new-idx")
	if err != nil {
		t.Fatalf("delete error: %v", err)
	}
}

func TestTemplates(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	err := svc.PutTemplate(&Template{
		Name:          "tpl1",
		IndexPatterns: []string{"logs-*"},
		Settings:      map[string]interface{}{"number_of_shards": 1},
	})
	if err != nil {
		t.Fatalf("put template error: %v", err)
	}

	templates, err := svc.ListTemplates()
	if err != nil {
		t.Fatalf("list templates error: %v", err)
	}
	if len(templates) != 1 {
		t.Errorf("expected 1 template, got %d", len(templates))
	}

	err = svc.DeleteTemplate("tpl1")
	if err != nil {
		t.Fatalf("delete template error: %v", err)
	}
}

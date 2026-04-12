package ingest

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	pipelines := map[string]map[string]interface{}{}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_ingest/pipeline":
			json.NewEncoder(w).Encode(pipelines)

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_ingest/pipeline/"):
			name := strings.TrimPrefix(r.URL.Path, "/_ingest/pipeline/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			pipelines[name] = body
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_ingest/pipeline/"):
			name := strings.TrimPrefix(r.URL.Path, "/_ingest/pipeline/")
			delete(pipelines, name)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPost && r.URL.Path == "/_ingest/pipeline/_simulate":
			json.NewEncoder(w).Encode(map[string]interface{}{
				"docs": []interface{}{},
			})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListPipelines(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	// Put a pipeline first
	if err := svc.PutPipeline("test-pipeline", &Pipeline{
		Description: "test",
		Processors:  []map[string]interface{}{{"set": map[string]interface{}{"field": "foo", "value": "bar"}}},
	}); err != nil {
		t.Fatalf("put pipeline error: %v", err)
	}

	pipelines, err := svc.ListPipelines()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(pipelines) != 1 {
		t.Errorf("expected 1 pipeline, got %d", len(pipelines))
	}
	if pipelines[0].Name != "test-pipeline" {
		t.Errorf("unexpected pipeline name: %s", pipelines[0].Name)
	}
}

func TestDeletePipeline(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	if err := svc.PutPipeline("to-delete", &Pipeline{
		Processors: []map[string]interface{}{},
	}); err != nil {
		t.Fatalf("put pipeline error: %v", err)
	}

	if err := svc.DeletePipeline("to-delete"); err != nil {
		t.Fatalf("delete error: %v", err)
	}

	pipelines, err := svc.ListPipelines()
	if err != nil {
		t.Fatalf("list error: %v", err)
	}
	if len(pipelines) != 0 {
		t.Errorf("expected 0 pipelines after delete, got %d", len(pipelines))
	}
}

func TestSimulatePipeline(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	req := &SimulateRequest{
		Pipeline: &Pipeline{
			Processors: []map[string]interface{}{
				{"set": map[string]interface{}{"field": "foo", "value": "bar"}},
			},
		},
		Docs: []map[string]interface{}{
			{"_index": "test", "_id": "1", "_source": map[string]interface{}{"foo": "original"}},
		},
	}

	result, err := svc.Simulate(req)
	if err != nil {
		t.Fatalf("simulate error: %v", err)
	}
	if result == nil {
		t.Error("expected non-nil result")
	}
}

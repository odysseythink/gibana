package reindex

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func setupMockES() *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/_reindex":
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"total":   100,
				"created": 100,
				"updated": 0,
				"deleted": 0,
				"batches": 1,
			})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestReindex(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	result, err := svc.Reindex(&ReindexRequest{
		SourceIndex: "source-idx",
		DestIndex:   "dest-idx",
	})
	if err != nil {
		t.Fatalf("reindex error: %v", err)
	}
	if result.Total != 100 {
		t.Errorf("expected total=100, got %d", result.Total)
	}
	if result.Created != 100 {
		t.Errorf("expected created=100, got %d", result.Created)
	}
}

func TestReindexWithQuery(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	result, err := svc.Reindex(&ReindexRequest{
		SourceIndex: "source-idx",
		DestIndex:   "dest-idx",
		Query:       map[string]interface{}{"match_all": map[string]interface{}{}},
	})
	if err != nil {
		t.Fatalf("reindex with query error: %v", err)
	}
	if result == nil {
		t.Error("expected non-nil result")
	}
}

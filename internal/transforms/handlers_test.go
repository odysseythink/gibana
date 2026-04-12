package transforms

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	transforms := map[string]map[string]interface{}{
		"my-transform": {
			"id": "my-transform",
			"source": map[string]interface{}{
				"index": []string{"logs-*"},
			},
			"dest": map[string]interface{}{
				"index": "logs-summary",
			},
			"pivot": map[string]interface{}{
				"group_by": map[string]interface{}{
					"timestamp": map[string]interface{}{
						"date_histogram": map[string]interface{}{
							"field":             "@timestamp",
							"calendar_interval": "1d",
						},
					},
				},
			},
		},
	}
	states := map[string]string{
		"my-transform": "stopped",
	}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_transform":
			list := make([]map[string]interface{}, 0, len(transforms))
			for _, t := range transforms {
				list = append(list, t)
			}
			json.NewEncoder(w).Encode(map[string]interface{}{
				"count":      len(list),
				"transforms": list,
			})

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_transform/"):
			id := strings.TrimPrefix(r.URL.Path, "/_transform/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			body["id"] = id
			transforms[id] = body
			states[id] = "stopped"
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_transform/"):
			id := strings.TrimPrefix(r.URL.Path, "/_transform/")
			delete(transforms, id)
			delete(states, id)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_start"):
			id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/_transform/"), "/_start")
			states[id] = "started"
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_stop"):
			id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/_transform/"), "/_stop")
			states[id] = "stopped"
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListTransforms(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	transforms, err := svc.ListTransforms()
	if err != nil {
		t.Fatalf("list transforms error: %v", err)
	}
	if len(transforms) != 1 {
		t.Errorf("expected 1 transform, got %d", len(transforms))
	}
	if transforms[0].ID != "my-transform" {
		t.Errorf("expected transform id 'my-transform', got '%s'", transforms[0].ID)
	}
}

func TestPutDeleteStartStopTransform(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	body := map[string]interface{}{
		"source": map[string]interface{}{
			"index": []string{"metrics-*"},
		},
		"dest": map[string]interface{}{
			"index": "metrics-summary",
		},
		"pivot": map[string]interface{}{},
	}

	err := svc.PutTransform("new-transform", body)
	if err != nil {
		t.Fatalf("put transform error: %v", err)
	}

	transforms, err := svc.ListTransforms()
	if err != nil {
		t.Fatalf("list transforms error: %v", err)
	}
	if len(transforms) != 2 {
		t.Errorf("expected 2 transforms after put, got %d", len(transforms))
	}

	err = svc.StartTransform("new-transform")
	if err != nil {
		t.Fatalf("start transform error: %v", err)
	}

	err = svc.StopTransform("new-transform")
	if err != nil {
		t.Fatalf("stop transform error: %v", err)
	}

	err = svc.DeleteTransform("new-transform")
	if err != nil {
		t.Fatalf("delete transform error: %v", err)
	}

	transforms, err = svc.ListTransforms()
	if err != nil {
		t.Fatalf("list transforms error: %v", err)
	}
	if len(transforms) != 1 {
		t.Errorf("expected 1 transform after delete, got %d", len(transforms))
	}
}

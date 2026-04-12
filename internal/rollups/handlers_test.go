package rollups

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func setupMockES() *httptest.Server {
	jobs := map[string]map[string]interface{}{
		"my-rollup-job": {
			"id":           "my-rollup-job",
			"index_pattern": "logs-*",
			"rollup_index":  "logs-rollup",
			"cron":          "*/30 * * * * ?",
			"page_size":     1000,
			"groups": map[string]interface{}{
				"date_histogram": map[string]interface{}{
					"field":    "@timestamp",
					"interval": "1h",
				},
			},
		},
	}
	states := map[string]string{
		"my-rollup-job": "stopped",
	}

	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_rollup/job":
			list := make([]map[string]interface{}, 0, len(jobs))
			for id, j := range jobs {
				list = append(list, map[string]interface{}{
					"config": j,
					"status": map[string]interface{}{"job_state": states[id]},
					"stats":  map[string]interface{}{},
				})
			}
			json.NewEncoder(w).Encode(map[string]interface{}{"jobs": list})

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/_rollup/job/"):
			id := strings.TrimPrefix(r.URL.Path, "/_rollup/job/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			body["id"] = id
			jobs[id] = body
			states[id] = "stopped"
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/_rollup/job/"):
			id := strings.TrimPrefix(r.URL.Path, "/_rollup/job/")
			delete(jobs, id)
			delete(states, id)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_start"):
			id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/_rollup/job/"), "/_start")
			states[id] = "started"
			json.NewEncoder(w).Encode(map[string]interface{}{"started": true})

		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/_stop"):
			id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/_rollup/job/"), "/_stop")
			states[id] = "stopped"
			json.NewEncoder(w).Encode(map[string]interface{}{"stopped": true})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
}

func TestListRollupJobs(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")
	jobs, err := svc.ListJobs()
	if err != nil {
		t.Fatalf("list jobs error: %v", err)
	}
	if len(jobs) != 1 {
		t.Errorf("expected 1 job, got %d", len(jobs))
	}
	if jobs[0].ID != "my-rollup-job" {
		t.Errorf("expected job id 'my-rollup-job', got '%s'", jobs[0].ID)
	}
}

func TestPutDeleteStartStopRollupJob(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	svc := NewService(es.URL, es.Client(), "", "")

	body := map[string]interface{}{
		"index_pattern": "metrics-*",
		"rollup_index":  "metrics-rollup",
		"cron":          "0 0 * * * ?",
		"page_size":     500,
		"groups": map[string]interface{}{
			"date_histogram": map[string]interface{}{
				"field":    "@timestamp",
				"interval": "1d",
			},
		},
	}

	err := svc.PutJob("new-rollup-job", body)
	if err != nil {
		t.Fatalf("put job error: %v", err)
	}

	jobs, err := svc.ListJobs()
	if err != nil {
		t.Fatalf("list jobs error: %v", err)
	}
	if len(jobs) != 2 {
		t.Errorf("expected 2 jobs after put, got %d", len(jobs))
	}

	err = svc.StartJob("new-rollup-job")
	if err != nil {
		t.Fatalf("start job error: %v", err)
	}

	err = svc.StopJob("new-rollup-job")
	if err != nil {
		t.Fatalf("stop job error: %v", err)
	}

	err = svc.DeleteJob("new-rollup-job")
	if err != nil {
		t.Fatalf("delete job error: %v", err)
	}

	jobs, err = svc.ListJobs()
	if err != nil {
		t.Fatalf("list jobs error: %v", err)
	}
	if len(jobs) != 1 {
		t.Errorf("expected 1 job after delete, got %d", len(jobs))
	}
}

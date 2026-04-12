// internal/alerts/scheduler_test.go
package alerts

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestEvaluate(t *testing.T) {
	tests := []struct {
		hits       int
		threshold  int
		comparator Comparator
		want       bool
	}{
		{hits: 10, threshold: 5, comparator: ComparatorGT, want: true},
		{hits: 5, threshold: 5, comparator: ComparatorGT, want: false},
		{hits: 3, threshold: 5, comparator: ComparatorLT, want: true},
		{hits: 5, threshold: 5, comparator: ComparatorLT, want: false},
		{hits: 5, threshold: 5, comparator: ComparatorEQ, want: true},
		{hits: 4, threshold: 5, comparator: ComparatorEQ, want: false},
	}
	for _, tt := range tests {
		got := evaluate(tt.hits, tt.threshold, tt.comparator)
		if got != tt.want {
			t.Errorf("evaluate(%d, %d, %s) = %v, want %v", tt.hits, tt.threshold, tt.comparator, got, tt.want)
		}
	}
}

func TestIsDue(t *testing.T) {
	now := time.Now()
	old := now.Add(-30 * time.Second)
	recent := now.Add(-5 * time.Second)

	cases := []struct {
		name string
		rule Rule
		due  bool
	}{
		{"disabled", Rule{Enabled: false, ScheduleSeconds: 10}, false},
		{"never run", Rule{Enabled: true, ScheduleSeconds: 10}, true},
		{"due (30s ago, 10s interval)", Rule{Enabled: true, ScheduleSeconds: 10, LastRunAt: &old}, true},
		{"not due yet", Rule{Enabled: true, ScheduleSeconds: 10, LastRunAt: &recent}, false},
		{"schedule too fast (< 10s)", Rule{Enabled: true, ScheduleSeconds: 5}, false},
	}
	for _, tc := range cases {
		got := tc.rule.IsDue(now)
		if got != tc.due {
			t.Errorf("%s: IsDue() = %v, want %v", tc.name, got, tc.due)
		}
	}
}

func TestExpandTemplate(t *testing.T) {
	rule := &Rule{
		Name:         "High errors",
		Threshold:    100,
		Comparator:   ComparatorGT,
		LastHitCount: 150,
		LastStatus:   "firing",
	}
	tpl := `{"rule":"{{name}}","count":{{count}},"threshold":{{threshold}}}`
	got := expandTemplate(tpl, rule)
	want := `{"rule":"High errors","count":150,"threshold":100}`
	if got != want {
		t.Errorf("expandTemplate() = %s, want %s", got, want)
	}
}

func TestSendWebhook(t *testing.T) {
	var called atomic.Bool
	var receivedBody string
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called.Store(true)
		body, _ := io.ReadAll(r.Body)
		receivedBody = string(body)
		w.WriteHeader(http.StatusOK)
	}))
	defer ts.Close()

	s := &Scheduler{httpClient: &http.Client{Timeout: 5 * time.Second}}
	rule := &Rule{
		Name:         "Test rule",
		WebhookURL:   ts.URL,
		WebhookBody:  `{"name":"{{name}}","hits":{{count}}}`,
		LastHitCount: 42,
	}
	if err := s.sendWebhook(rule); err != nil {
		t.Fatalf("sendWebhook error: %v", err)
	}
	if !called.Load() {
		t.Fatal("expected webhook to be called")
	}
	if !strings.Contains(receivedBody, `"name":"Test rule"`) || !strings.Contains(receivedBody, `"hits":42`) {
		t.Errorf("unexpected webhook body: %s", receivedBody)
	}
}

func TestSendWebhookNon2xx(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
		w.Write([]byte("boom"))
	}))
	defer ts.Close()

	s := &Scheduler{httpClient: &http.Client{Timeout: 5 * time.Second}}
	rule := &Rule{Name: "Fail", WebhookURL: ts.URL}
	err := s.sendWebhook(rule)
	if err == nil {
		t.Fatal("expected error for 500 response")
	}
	if !strings.Contains(err.Error(), "500") {
		t.Errorf("expected 500 in error, got: %v", err)
	}
}

func TestRunSearchParsesTotal(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"hits": map[string]interface{}{
				"total": map[string]interface{}{"value": 42},
			},
		})
	}))
	defer ts.Close()

	s := &Scheduler{
		esURL:    ts.URL,
		esClient: ts.Client(),
	}
	count, err := s.runSearch("test-idx", map[string]interface{}{"query": map[string]interface{}{"match_all": map[string]interface{}{}}})
	if err != nil {
		t.Fatalf("runSearch error: %v", err)
	}
	if count != 42 {
		t.Errorf("expected 42, got %d", count)
	}
}

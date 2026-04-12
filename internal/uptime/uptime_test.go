// internal/uptime/uptime_test.go
package uptime

import (
	"net"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestIsDue(t *testing.T) {
	now := time.Now()
	old := now.Add(-30 * time.Second)
	recent := now.Add(-2 * time.Second)

	cases := []struct {
		name    string
		monitor Monitor
		due     bool
	}{
		{"disabled", Monitor{Enabled: false, IntervalSeconds: 10}, false},
		{"never run", Monitor{Enabled: true, IntervalSeconds: 10}, true},
		{"due", Monitor{Enabled: true, IntervalSeconds: 10, LastCheckAt: &old}, true},
		{"not yet", Monitor{Enabled: true, IntervalSeconds: 10, LastCheckAt: &recent}, false},
		{"interval too short", Monitor{Enabled: true, IntervalSeconds: 5}, false},
	}
	for _, tc := range cases {
		got := tc.monitor.IsDue(now)
		if got != tc.due {
			t.Errorf("%s: IsDue() = %v, want %v", tc.name, got, tc.due)
		}
	}
}

func TestCheckHTTPSuccess(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("ok"))
	}))
	defer ts.Close()

	s := &Scheduler{}
	status, latency, code, err := s.checkHTTP(ts.URL, 5*time.Second, 0)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if status != StatusUp {
		t.Errorf("expected up, got %s", status)
	}
	if code != 200 {
		t.Errorf("expected 200, got %d", code)
	}
	if latency < 0 {
		t.Errorf("expected non-negative latency, got %d", latency)
	}
}

func TestCheckHTTPFailure(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer ts.Close()

	s := &Scheduler{}
	status, _, code, err := s.checkHTTP(ts.URL, 5*time.Second, 0)
	if err == nil {
		t.Fatal("expected error for 500 response")
	}
	if status != StatusDown {
		t.Errorf("expected down, got %s", status)
	}
	if code != 500 {
		t.Errorf("expected 500, got %d", code)
	}
}

func TestCheckHTTPExpectedCode(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusAccepted) // 202
	}))
	defer ts.Close()

	s := &Scheduler{}
	// 202 is not the default 2xx success — but it IS, so with expected=0 it's up.
	status, _, _, err := s.checkHTTP(ts.URL, 5*time.Second, 0)
	if err != nil {
		t.Fatalf("expected 202 to be up by default, got err: %v", err)
	}
	if status != StatusUp {
		t.Errorf("expected up, got %s", status)
	}

	// With expectedCode=200, 202 should be down
	status, _, _, err = s.checkHTTP(ts.URL, 5*time.Second, 200)
	if err == nil {
		t.Fatal("expected err when actual != expected code")
	}
	if status != StatusDown {
		t.Errorf("expected down, got %s", status)
	}
}

func TestCheckTCPSuccess(t *testing.T) {
	// Stand up a local TCP listener
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()

	go func() {
		conn, err := ln.Accept()
		if err == nil {
			conn.Close()
		}
	}()

	_, portStr, _ := net.SplitHostPort(ln.Addr().String())
	var port int
	fmt := "%d"
	_ = fmt
	// Use fmt.Sscanf equivalent
	if _, err := stringToInt(portStr, &port); err != nil {
		t.Fatal(err)
	}

	s := &Scheduler{}
	status, latency, err := s.checkTCP("127.0.0.1", port, 2*time.Second)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if status != StatusUp {
		t.Errorf("expected up, got %s", status)
	}
	if latency < 0 {
		t.Errorf("expected non-negative latency, got %d", latency)
	}
}

func TestCheckTCPFailure(t *testing.T) {
	s := &Scheduler{}
	// Port 1 is almost certainly not listening
	status, _, err := s.checkTCP("127.0.0.1", 1, 500*time.Millisecond)
	if err == nil {
		t.Fatal("expected error for closed port")
	}
	if status != StatusDown {
		t.Errorf("expected down, got %s", status)
	}
}

// stringToInt is a tiny helper so the test file doesn't need fmt import.
func stringToInt(s string, out *int) (int, error) {
	*out = 0
	for _, c := range s {
		if c < '0' || c > '9' {
			return 0, fmtError("not a number")
		}
		*out = *out*10 + int(c-'0')
	}
	return *out, nil
}

type fmtErr string

func (f fmtErr) Error() string { return string(f) }
func fmtError(s string) error  { return fmtErr(s) }

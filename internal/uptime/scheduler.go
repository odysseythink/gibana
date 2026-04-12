// internal/uptime/scheduler.go
package uptime

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"sync"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spaces"
)

const resultsIndex = ".uptime-data"

type Scheduler struct {
	store     *savedobj.Store
	svc       *Service
	spacesSvc *spaces.Service

	esURL    string
	esClient *http.Client
	esUser   string
	esPass   string

	// HTTP client for actual uptime checks (separate from the ES client)
	checkClient *http.Client

	tickInterval time.Duration
	indexReady   bool

	stop chan struct{}
	wg   sync.WaitGroup
}

func NewScheduler(
	store *savedobj.Store,
	svc *Service,
	spacesSvc *spaces.Service,
	esURL string,
	esClient *http.Client,
	esUser, esPass string,
) *Scheduler {
	return &Scheduler{
		store:        store,
		svc:          svc,
		spacesSvc:    spacesSvc,
		esURL:        esURL,
		esClient:     esClient,
		esUser:       esUser,
		esPass:       esPass,
		checkClient:  &http.Client{},
		tickInterval: 5 * time.Second,
		stop:         make(chan struct{}),
	}
}

func (s *Scheduler) Start(ctx context.Context) {
	s.wg.Add(1)
	go s.loop(ctx)
	slog.Info("Uptime scheduler started", "tick", s.tickInterval)
}

func (s *Scheduler) Stop() {
	close(s.stop)
	s.wg.Wait()
	slog.Info("Uptime scheduler stopped")
}

func (s *Scheduler) loop(ctx context.Context) {
	defer s.wg.Done()
	ticker := time.NewTicker(s.tickInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-s.stop:
			return
		case <-ticker.C:
			s.tick()
		}
	}
}

func (s *Scheduler) tick() {
	spacesList, err := s.spacesSvc.List()
	if err != nil {
		slog.Warn("uptime: failed to list spaces", "error", err)
		return
	}
	seen := map[string]bool{}
	for _, sp := range spacesList {
		seen[sp.ID] = true
	}
	if !seen[spaces.DefaultSpaceID] {
		spacesList = append(spacesList, spaces.Space{ID: spaces.DefaultSpaceID})
	}

	now := time.Now()
	for _, sp := range spacesList {
		monitors, err := s.svc.List(sp.ID)
		if err != nil {
			slog.Warn("uptime: failed to list monitors", "space", sp.ID, "error", err)
			continue
		}
		for i := range monitors {
			m := monitors[i]
			if !m.IsDue(now) {
				continue
			}
			s.ExecuteMonitor(sp.ID, &m)
		}
	}
}

// ExecuteMonitor runs a single check regardless of schedule.
func (s *Scheduler) ExecuteMonitor(namespace string, m *Monitor) {
	now := time.Now()
	m.LastCheckAt = &now

	var result CheckResult
	result.Timestamp = now.UTC().Format(time.RFC3339Nano)
	result.EpochMs = now.UnixMilli()
	result.MonitorID = m.ID
	result.MonitorName = m.Name
	result.Type = string(m.Type)

	timeout := time.Duration(m.TimeoutSeconds) * time.Second
	if timeout <= 0 {
		timeout = 5 * time.Second
	}

	switch m.Type {
	case MonitorTypeHTTP:
		status, latency, code, err := s.checkHTTP(m.URL, timeout, m.ExpectedStatusCode)
		result.Status = string(status)
		result.LatencyMs = latency
		result.StatusCode = code
		result.URL = m.URL
		if err != nil {
			result.Error = err.Error()
		}
	case MonitorTypeTCP:
		status, latency, err := s.checkTCP(m.Host, m.Port, timeout)
		result.Status = string(status)
		result.LatencyMs = latency
		result.Host = m.Host
		result.Port = m.Port
		if err != nil {
			result.Error = err.Error()
		}
	default:
		result.Status = string(StatusDown)
		result.Error = fmt.Sprintf("unknown monitor type: %s", m.Type)
	}

	// Persist check result into .uptime-data (fire-and-forget error)
	if err := s.writeResult(&result); err != nil {
		slog.Warn("uptime: failed to write result", "monitor", m.Name, "error", err)
	}

	// Persist last-run state onto the monitor itself
	m.LastStatus = Status(result.Status)
	m.LastLatency = result.LatencyMs
	m.LastError = result.Error
	if _, err := s.svc.Update(namespace, m); err != nil {
		slog.Warn("uptime: failed to persist monitor state", "monitor", m.Name, "error", err)
	}
}

// checkHTTP returns status, latency in ms, status code, and any error.
func (s *Scheduler) checkHTTP(url string, timeout time.Duration, expectedCode int) (Status, int, int, error) {
	client := &http.Client{Timeout: timeout}
	start := time.Now()
	resp, err := client.Get(url)
	latency := int(time.Since(start).Milliseconds())
	if err != nil {
		return StatusDown, latency, 0, err
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body) // drain

	code := resp.StatusCode
	ok := false
	if expectedCode > 0 {
		ok = code == expectedCode
	} else {
		ok = code >= 200 && code < 300
	}
	if !ok {
		return StatusDown, latency, code, fmt.Errorf("unexpected status: %d", code)
	}
	return StatusUp, latency, code, nil
}

// checkTCP returns status, latency in ms, and any error.
func (s *Scheduler) checkTCP(host string, port int, timeout time.Duration) (Status, int, error) {
	if host == "" || port == 0 {
		return StatusDown, 0, fmt.Errorf("host and port required")
	}
	addr := net.JoinHostPort(host, fmt.Sprintf("%d", port))
	start := time.Now()
	conn, err := net.DialTimeout("tcp", addr, timeout)
	latency := int(time.Since(start).Milliseconds())
	if err != nil {
		return StatusDown, latency, err
	}
	conn.Close()
	return StatusUp, latency, nil
}

// writeResult POSTs the check result as a new doc into .uptime-data.
// Auto-creates the index with an epoch_ms long mapping on first use so that
// range queries on epoch_ms work (Elastigo defaults to text for unknown fields).
func (s *Scheduler) writeResult(result *CheckResult) error {
	s.ensureIndex()

	data, err := json.Marshal(result)
	if err != nil {
		return err
	}
	url := fmt.Sprintf("%s/%s/_doc?refresh=wait_for", s.esURL, resultsIndex)
	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.esClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

// ensureIndex creates .uptime-data once per process lifetime with explicit
// mappings: epoch_ms as long, status and monitor_id as keyword.
func (s *Scheduler) ensureIndex() {
	if s.indexReady {
		return
	}
	mapping := map[string]interface{}{
		"settings": map[string]interface{}{
			"number_of_shards":     1,
			"number_of_replicas":   0,
			"auto_expand_replicas": "0-1",
		},
		"mappings": map[string]interface{}{
			"properties": map[string]interface{}{
				"epoch_ms":     map[string]interface{}{"type": "long"},
				"monitor_id":   map[string]interface{}{"type": "keyword"},
				"monitor_name": map[string]interface{}{"type": "keyword"},
				"type":         map[string]interface{}{"type": "keyword"},
				"status":       map[string]interface{}{"type": "keyword"},
				"latency_ms":   map[string]interface{}{"type": "long"},
				"status_code":  map[string]interface{}{"type": "long"},
				"url":          map[string]interface{}{"type": "keyword"},
				"host":         map[string]interface{}{"type": "keyword"},
				"port":         map[string]interface{}{"type": "long"},
			},
		},
	}
	data, _ := json.Marshal(mapping)
	req, _ := http.NewRequest(http.MethodPut, s.esURL+"/"+resultsIndex, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.esClient.Do(req)
	if err == nil {
		resp.Body.Close()
	}
	s.indexReady = true
}

// internal/uptime/types.go
package uptime

import "time"

type MonitorType string

const (
	MonitorTypeHTTP MonitorType = "http"
	MonitorTypeTCP  MonitorType = "tcp"
)

type Status string

const (
	StatusUp   Status = "up"
	StatusDown Status = "down"
)

// Monitor is a scheduled uptime check definition. Stored as a saved object
// (type = "uptime-monitor") so it inherits space scoping and CRUD endpoints.
type Monitor struct {
	ID              string      `json:"id"`
	Name            string      `json:"name"`
	Type            MonitorType `json:"type"`
	Enabled         bool        `json:"enabled"`
	IntervalSeconds int         `json:"intervalSeconds"`
	TimeoutSeconds  int         `json:"timeoutSeconds"`

	// HTTP-specific
	URL                string `json:"url,omitempty"`
	ExpectedStatusCode int    `json:"expectedStatusCode,omitempty"` // 0 = any 2xx

	// TCP-specific
	Host string `json:"host,omitempty"`
	Port int    `json:"port,omitempty"`

	// Last run state
	LastCheckAt *time.Time `json:"lastCheckAt,omitempty"`
	LastStatus  Status     `json:"lastStatus,omitempty"`
	LastLatency int        `json:"lastLatencyMs"` // not omitempty — 0ms is a valid latency
	LastError   string     `json:"lastError,omitempty"`
}

// IsDue returns true if the monitor should run at the given time.
func (m *Monitor) IsDue(now time.Time) bool {
	if !m.Enabled {
		return false
	}
	if m.IntervalSeconds < 10 {
		return false
	}
	if m.LastCheckAt == nil {
		return true
	}
	return now.Sub(*m.LastCheckAt) >= time.Duration(m.IntervalSeconds)*time.Second
}

// CheckResult is the document shape stored in the .uptime-data index.
// Uses epoch_ms (long) as the primary timestamp for range queries because
// Elastigo's range query on date fields is stubbed — see Phase 7 plan.
type CheckResult struct {
	Timestamp   string `json:"@timestamp"` // ISO8601 string for human display
	EpochMs     int64  `json:"epoch_ms"`   // Long, queryable via range
	MonitorID   string `json:"monitor_id"`
	MonitorName string `json:"monitor_name"`
	Type        string `json:"type"`
	Status      string `json:"status"` // "up" or "down"
	LatencyMs   int    `json:"latency_ms"`
	StatusCode  int    `json:"status_code,omitempty"` // HTTP only
	URL         string `json:"url,omitempty"`
	Host        string `json:"host,omitempty"`
	Port        int    `json:"port,omitempty"`
	Error       string `json:"error,omitempty"`
}

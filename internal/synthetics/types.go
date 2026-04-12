// internal/synthetics/types.go
package synthetics

import "time"

// MonitorType defines the type of synthetic monitor.
type MonitorType string

const (
	MonitorTypeHTTP    MonitorType = "http"
	MonitorTypeTCP     MonitorType = "tcp"
	MonitorTypeBrowser MonitorType = "browser"
)

// Monitor represents a synthetic monitoring definition.
type Monitor struct {
	ID              string      `json:"id"`
	Name            string      `json:"name"`
	Type            MonitorType `json:"type"`
	Enabled         bool        `json:"enabled"`
	URL             string      `json:"url,omitempty"`
	Host            string      `json:"host,omitempty"`
	Port            int         `json:"port,omitempty"`
	Script          string      `json:"script,omitempty"` // inline script for browser monitors
	IntervalSeconds int         `json:"intervalSeconds"`
	TimeoutSeconds  int         `json:"timeoutSeconds"`
	Tags            []string    `json:"tags,omitempty"`

	// Last check state
	LastStatus  string     `json:"lastStatus,omitempty"`
	LastCheckAt *time.Time `json:"lastCheckAt,omitempty"`
	UptimePct   float64    `json:"uptimePercent"`
}

// CheckResult represents a single synthetic check result.
type CheckResult struct {
	ID          string `json:"id"`
	MonitorID   string `json:"monitorId"`
	MonitorName string `json:"monitorName"`
	Timestamp   string `json:"timestamp"`
	Status      string `json:"status"` // "up" or "down"
	DurationMs  int    `json:"durationMs"`
	Error       string `json:"error,omitempty"`
	Screenshot  string `json:"screenshot,omitempty"` // base64 PNG for browser monitors
}

// internal/alerts/types.go
package alerts

import "time"

type Comparator string

const (
	ComparatorGT Comparator = "gt"
	ComparatorLT Comparator = "lt"
	ComparatorEQ Comparator = "eq"
)

// Rule is a scheduled alert definition. Stored as a `rule` saved object,
// space-scoped like every other Kibana-Go saved object.
type Rule struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
	Enabled     bool   `json:"enabled"`

	// Schedule: run this rule every ScheduleSeconds (minimum 10)
	ScheduleSeconds int `json:"scheduleSeconds"`

	// Query — runs against the data view's index pattern
	DataViewID       string `json:"dataViewId"`
	Query            string `json:"query,omitempty"`  // query_string syntax
	TimeRangeMinutes int    `json:"timeRangeMinutes"` // lookback window in minutes

	// Threshold
	Threshold  int        `json:"threshold"`
	Comparator Comparator `json:"comparator"`

	// Action — single webhook for MVP
	WebhookURL  string `json:"webhookUrl"`
	WebhookBody string `json:"webhookBody,omitempty"` // template

	// Execution state (updated by scheduler)
	LastRunAt    *time.Time `json:"lastRunAt,omitempty"`
	LastStatus   string     `json:"lastStatus,omitempty"` // "ok", "firing", "error"
	LastHitCount int        `json:"lastHitCount,omitempty"`
	LastError    string     `json:"lastError,omitempty"`
	FiredAt      *time.Time `json:"firedAt,omitempty"` // last time action ran
}

// IsDue returns true if the rule should run now.
func (r *Rule) IsDue(now time.Time) bool {
	if !r.Enabled {
		return false
	}
	if r.ScheduleSeconds < 10 {
		return false // refuse to run rules faster than 10s
	}
	if r.LastRunAt == nil {
		return true
	}
	return now.Sub(*r.LastRunAt) >= time.Duration(r.ScheduleSeconds)*time.Second
}

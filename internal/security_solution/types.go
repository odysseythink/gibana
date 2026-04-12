// internal/security_solution/types.go
package security_solution

import "time"

// Severity levels for detection rules
type Severity string

const (
	SeverityLow      Severity = "low"
	SeverityMedium   Severity = "medium"
	SeverityHigh     Severity = "high"
	SeverityCritical Severity = "critical"
)

// RuleType defines the detection rule query language
type RuleType string

const (
	RuleTypeQuery RuleType = "query"
	RuleTypeEQL   RuleType = "eql"
	RuleTypeThreshold RuleType = "threshold"
)

// SignalStatus is the lifecycle status of a signal
type SignalStatus string

const (
	SignalStatusOpen         SignalStatus = "open"
	SignalStatusAcknowledged SignalStatus = "acknowledged"
	SignalStatusClosed       SignalStatus = "closed"
)

// DetectionRule represents a SIEM detection rule stored as a saved object.
type DetectionRule struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Description string   `json:"description,omitempty"`
	Enabled     bool     `json:"enabled"`
	RuleID      string   `json:"rule_id,omitempty"` // stable external identifier
	Type        RuleType `json:"type"`

	// Query definition
	Query    string `json:"query,omitempty"`    // KQL or EQL query
	Language string `json:"language,omitempty"` // "kuery" | "eql" | "lucene"
	Index    []string `json:"index,omitempty"`  // index patterns to query

	// Risk & severity
	Severity  Severity `json:"severity"`
	RiskScore int      `json:"risk_score"`

	// Schedule
	Interval string `json:"interval,omitempty"` // e.g. "5m"

	// Tags
	Tags []string `json:"tags,omitempty"`

	// Metadata
	CreatedAt *time.Time `json:"created_at,omitempty"`
	UpdatedAt *time.Time `json:"updated_at,omitempty"`
	CreatedBy string     `json:"created_by,omitempty"`
	UpdatedBy string     `json:"updated_by,omitempty"`

	// Execution state
	LastRunAt     *time.Time `json:"last_run_at,omitempty"`
	LastRunStatus string     `json:"last_run_status,omitempty"` // "succeeded" | "failed"
	LastRunError  string     `json:"last_run_error,omitempty"`
}

// Signal represents a generated alert from a detection rule (stored in .siem-signals-*)
type Signal struct {
	ID          string      `json:"id"`
	RuleID      string      `json:"rule_id"`
	RuleName    string      `json:"rule_name"`
	Severity    Severity    `json:"severity"`
	RiskScore   int         `json:"risk_score"`
	Status      SignalStatus `json:"status"`
	Timestamp   time.Time   `json:"@timestamp"`
	Description string      `json:"description,omitempty"`
	SourceIP    string      `json:"source_ip,omitempty"`
	DestIP      string      `json:"dest_ip,omitempty"`
	HostName    string      `json:"host_name,omitempty"`
	UserName    string      `json:"user_name,omitempty"`
	Tags        []string    `json:"tags,omitempty"`
}

// Timeline is a saved investigation timeline
type Timeline struct {
	ID          string     `json:"id"`
	Title       string     `json:"title"`
	Description string     `json:"description,omitempty"`
	Columns     []TimelineColumn `json:"columns,omitempty"`
	DataProviders []DataProvider `json:"data_providers,omitempty"`
	DateRange   *DateRange `json:"date_range,omitempty"`
	Notes       string     `json:"notes,omitempty"`
	CreatedAt   *time.Time `json:"created_at,omitempty"`
	UpdatedAt   *time.Time `json:"updated_at,omitempty"`
	CreatedBy   string     `json:"created_by,omitempty"`
}

// TimelineColumn defines columns shown in a timeline
type TimelineColumn struct {
	ColumnHeaderType string `json:"column_header_type"`
	ID               string `json:"id"`
	Width            int    `json:"width,omitempty"`
}

// DataProvider is a filter condition in a timeline
type DataProvider struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Enabled  bool   `json:"enabled"`
	Excluded bool   `json:"excluded"`
	Field    string `json:"field"`
	Value    string `json:"value"`
}

// DateRange is a time window for timeline investigation
type DateRange struct {
	Start string `json:"start"`
	End   string `json:"end"`
}

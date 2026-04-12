// internal/reporting/types.go
package reporting

import "time"

// ReportJob represents a queued/completed report generation job.
type ReportJob struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Type      string    `json:"type"` // "pdf" | "csv"
	Status    string    `json:"status"` // "pending" | "processing" | "completed" | "failed"
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	ObjectID  string    `json:"object_id,omitempty"`
	ErrorMsg  string    `json:"error_msg,omitempty"`
}

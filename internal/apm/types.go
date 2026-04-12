// internal/apm/types.go
package apm

// APMService represents an APM-instrumented service discovered from apm-* indices.
type APMService struct {
	Name        string  `json:"name"`
	Language    string  `json:"language,omitempty"`
	Version     string  `json:"version,omitempty"`
	Environment string  `json:"environment,omitempty"`
	AvgLatency  float64 `json:"avgLatencyMs"`
	Throughput  float64 `json:"throughputRpm"`
	ErrorRate   float64 `json:"errorRate"`
}

// Transaction represents a single APM transaction.
type Transaction struct {
	ID          string  `json:"id"`
	TraceID     string  `json:"traceId"`
	Name        string  `json:"name"`
	Type        string  `json:"type"`
	DurationMs  float64 `json:"durationMs"`
	Result      string  `json:"result,omitempty"`
	Timestamp   string  `json:"timestamp"`
}

// ErrorEvent represents an APM error event.
type ErrorEvent struct {
	ID          string `json:"id"`
	TraceID     string `json:"traceId,omitempty"`
	Message     string `json:"message"`
	Type        string `json:"type,omitempty"`
	Culprit     string `json:"culprit,omitempty"`
	Timestamp   string `json:"timestamp"`
}

// Span represents a single span in a distributed trace.
type Span struct {
	ID         string  `json:"id"`
	TraceID    string  `json:"traceId"`
	ParentID   string  `json:"parentId,omitempty"`
	Name       string  `json:"name"`
	Type       string  `json:"type"`
	Subtype    string  `json:"subtype,omitempty"`
	DurationMs float64 `json:"durationMs"`
	StartMs    float64 `json:"startMs"`
	ServiceName string `json:"serviceName,omitempty"`
}

// Trace is a collection of spans forming a distributed trace.
type Trace struct {
	ID    string `json:"id"`
	Spans []Span `json:"spans"`
}

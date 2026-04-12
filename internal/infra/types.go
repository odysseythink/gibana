// internal/infra/types.go
package infra

// Host represents a host discovered from metricbeat-* indices.
type Host struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	IP       string  `json:"ip,omitempty"`
	OS       string  `json:"os,omitempty"`
	CPUPct   float64 `json:"cpuPercent"`
	MemPct   float64 `json:"memPercent"`
	DiskPct  float64 `json:"diskPercent"`
	LastSeen string  `json:"lastSeen,omitempty"`
}

// MetricPoint is a single time-series data point.
type MetricPoint struct {
	Timestamp string  `json:"timestamp"`
	Value     float64 `json:"value"`
}

// HostMetrics holds time-series metric data for a host.
type HostMetrics struct {
	HostID string        `json:"hostId"`
	CPU    []MetricPoint `json:"cpu"`
	Memory []MetricPoint `json:"memory"`
	Disk   []MetricPoint `json:"disk"`
}

// Container represents a container discovered from metricbeat-* indices.
type Container struct {
	ID      string  `json:"id"`
	Name    string  `json:"name"`
	Image   string  `json:"image,omitempty"`
	Runtime string  `json:"runtime,omitempty"`
	CPUPct  float64 `json:"cpuPercent"`
	MemPct  float64 `json:"memPercent"`
	Status  string  `json:"status,omitempty"`
}

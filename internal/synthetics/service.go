// internal/synthetics/service.go
package synthetics

import (
	"fmt"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

// Service manages synthetic monitors via the saved objects store.
type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

// List returns all synthetic monitors in the given namespace.
func (s *Service) List(namespace string) ([]Monitor, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "synthetics-monitor", PerPage: 500})
	if err != nil {
		return nil, err
	}
	out := make([]Monitor, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		out = append(out, attrsToMonitor(obj.ID, obj.Attributes))
	}
	return out, nil
}

// Get returns a single monitor by ID.
func (s *Service) Get(namespace, id string) (*Monitor, error) {
	obj, err := s.store.Get(namespace, "synthetics-monitor", id)
	if err != nil {
		return nil, err
	}
	m := attrsToMonitor(obj.ID, obj.Attributes)
	return &m, nil
}

// Create creates a new synthetic monitor.
func (s *Service) Create(namespace string, m *Monitor) (*Monitor, error) {
	if m.Name == "" {
		return nil, fmt.Errorf("name is required")
	}
	if m.IntervalSeconds < 10 {
		return nil, fmt.Errorf("intervalSeconds must be >= 10")
	}
	if m.Type != MonitorTypeHTTP && m.Type != MonitorTypeTCP && m.Type != MonitorTypeBrowser {
		return nil, fmt.Errorf("type must be 'http', 'tcp', or 'browser'")
	}
	obj := &savedobj.SavedObject{
		ID:         m.ID,
		Type:       "synthetics-monitor",
		Attributes: monitorToAttrs(m),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	m.ID = created.ID
	return m, nil
}

// ListResults returns recent check results for a monitor from saved objects.
func (s *Service) ListResults(namespace, monitorID string) ([]CheckResult, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "synthetics-result", PerPage: 100})
	if err != nil {
		return nil, err
	}
	out := make([]CheckResult, 0)
	for _, obj := range result.SavedObjects {
		if mid, ok := obj.Attributes["monitorId"].(string); ok && mid == monitorID {
			out = append(out, attrsToResult(obj.ID, obj.Attributes))
		}
	}
	return out, nil
}

func monitorToAttrs(m *Monitor) map[string]interface{} {
	attrs := map[string]interface{}{
		"name":            m.Name,
		"type":            string(m.Type),
		"enabled":         m.Enabled,
		"intervalSeconds": m.IntervalSeconds,
		"timeoutSeconds":  m.TimeoutSeconds,
		"uptimePercent":   m.UptimePct,
	}
	if m.URL != "" {
		attrs["url"] = m.URL
	}
	if m.Host != "" {
		attrs["host"] = m.Host
	}
	if m.Port != 0 {
		attrs["port"] = m.Port
	}
	if m.Script != "" {
		attrs["script"] = m.Script
	}
	if m.LastStatus != "" {
		attrs["lastStatus"] = m.LastStatus
	}
	if m.LastCheckAt != nil {
		attrs["lastCheckAt"] = m.LastCheckAt.Format(time.RFC3339)
	}
	return attrs
}

func attrsToMonitor(id string, attrs map[string]interface{}) Monitor {
	m := Monitor{ID: id}
	if v, ok := attrs["name"].(string); ok {
		m.Name = v
	}
	if v, ok := attrs["type"].(string); ok {
		m.Type = MonitorType(v)
	}
	if v, ok := attrs["enabled"].(bool); ok {
		m.Enabled = v
	}
	if v, ok := attrs["intervalSeconds"].(float64); ok {
		m.IntervalSeconds = int(v)
	}
	if v, ok := attrs["timeoutSeconds"].(float64); ok {
		m.TimeoutSeconds = int(v)
	}
	if v, ok := attrs["url"].(string); ok {
		m.URL = v
	}
	if v, ok := attrs["host"].(string); ok {
		m.Host = v
	}
	if v, ok := attrs["port"].(float64); ok {
		m.Port = int(v)
	}
	if v, ok := attrs["script"].(string); ok {
		m.Script = v
	}
	if v, ok := attrs["lastStatus"].(string); ok {
		m.LastStatus = v
	}
	if v, ok := attrs["lastCheckAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			m.LastCheckAt = &t
		}
	}
	if v, ok := attrs["uptimePercent"].(float64); ok {
		m.UptimePct = v
	}
	return m
}

func attrsToResult(id string, attrs map[string]interface{}) CheckResult {
	cr := CheckResult{ID: id}
	if v, ok := attrs["monitorId"].(string); ok {
		cr.MonitorID = v
	}
	if v, ok := attrs["monitorName"].(string); ok {
		cr.MonitorName = v
	}
	if v, ok := attrs["timestamp"].(string); ok {
		cr.Timestamp = v
	}
	if v, ok := attrs["status"].(string); ok {
		cr.Status = v
	}
	if v, ok := attrs["durationMs"].(float64); ok {
		cr.DurationMs = int(v)
	}
	if v, ok := attrs["error"].(string); ok {
		cr.Error = v
	}
	return cr
}

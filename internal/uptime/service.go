// internal/uptime/service.go
package uptime

import (
	"fmt"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

func (s *Service) List(namespace string) ([]Monitor, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "uptime-monitor", PerPage: 500})
	if err != nil {
		return nil, err
	}
	out := make([]Monitor, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		out = append(out, attrsToMonitor(obj.ID, obj.Attributes))
	}
	return out, nil
}

func (s *Service) Get(namespace, id string) (*Monitor, error) {
	obj, err := s.store.Get(namespace, "uptime-monitor", id)
	if err != nil {
		return nil, err
	}
	m := attrsToMonitor(obj.ID, obj.Attributes)
	return &m, nil
}

func (s *Service) Create(namespace string, m *Monitor) (*Monitor, error) {
	if m.IntervalSeconds < 10 {
		return nil, fmt.Errorf("intervalSeconds must be >= 10")
	}
	if m.Type != MonitorTypeHTTP && m.Type != MonitorTypeTCP {
		return nil, fmt.Errorf("type must be 'http' or 'tcp'")
	}
	obj := &savedobj.SavedObject{
		ID:         m.ID,
		Type:       "uptime-monitor",
		Attributes: monitorToAttrs(m),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	m.ID = created.ID
	return m, nil
}

func (s *Service) Update(namespace string, m *Monitor) (*Monitor, error) {
	obj := &savedobj.SavedObject{
		ID:         m.ID,
		Type:       "uptime-monitor",
		Attributes: monitorToAttrs(m),
	}
	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return m, nil
}

func (s *Service) Delete(namespace, id string) error {
	return s.store.Delete(namespace, "uptime-monitor", id)
}

func monitorToAttrs(m *Monitor) map[string]interface{} {
	attrs := map[string]interface{}{
		"name":               m.Name,
		"type":               string(m.Type),
		"enabled":            m.Enabled,
		"intervalSeconds":    m.IntervalSeconds,
		"timeoutSeconds":     m.TimeoutSeconds,
		"url":                m.URL,
		"expectedStatusCode": m.ExpectedStatusCode,
		"host":               m.Host,
		"port":               m.Port,
		"lastStatus":         string(m.LastStatus),
		"lastLatencyMs":      m.LastLatency,
	}
	if m.LastCheckAt != nil {
		attrs["lastCheckAt"] = m.LastCheckAt.Format(time.RFC3339)
	}
	if m.LastError != "" {
		attrs["lastError"] = m.LastError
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
	if v, ok := attrs["expectedStatusCode"].(float64); ok {
		m.ExpectedStatusCode = int(v)
	}
	if v, ok := attrs["host"].(string); ok {
		m.Host = v
	}
	if v, ok := attrs["port"].(float64); ok {
		m.Port = int(v)
	}
	if v, ok := attrs["lastCheckAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			m.LastCheckAt = &t
		}
	}
	if v, ok := attrs["lastStatus"].(string); ok {
		m.LastStatus = Status(v)
	}
	if v, ok := attrs["lastLatencyMs"].(float64); ok {
		m.LastLatency = int(v)
	}
	if v, ok := attrs["lastError"].(string); ok {
		m.LastError = v
	}
	return m
}

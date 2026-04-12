// internal/alerts/service.go
package alerts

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

func (s *Service) List(namespace string) ([]Rule, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "rule", PerPage: 500})
	if err != nil {
		return nil, err
	}
	rules := make([]Rule, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		rules = append(rules, attrsToRule(obj.ID, obj.Attributes))
	}
	return rules, nil
}

func (s *Service) Get(namespace, id string) (*Rule, error) {
	obj, err := s.store.Get(namespace, "rule", id)
	if err != nil {
		return nil, err
	}
	rule := attrsToRule(obj.ID, obj.Attributes)
	return &rule, nil
}

func (s *Service) Create(namespace string, rule *Rule) (*Rule, error) {
	if rule.ScheduleSeconds < 10 {
		return nil, fmt.Errorf("scheduleSeconds must be >= 10")
	}
	obj := &savedobj.SavedObject{
		ID:         rule.ID,
		Type:       "rule",
		Attributes: ruleToAttrs(rule),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	rule.ID = created.ID
	return rule, nil
}

func (s *Service) Update(namespace string, rule *Rule) (*Rule, error) {
	obj := &savedobj.SavedObject{
		ID:         rule.ID,
		Type:       "rule",
		Attributes: ruleToAttrs(rule),
	}
	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return rule, nil
}

func (s *Service) Delete(namespace, id string) error {
	return s.store.Delete(namespace, "rule", id)
}

func ruleToAttrs(r *Rule) map[string]interface{} {
	attrs := map[string]interface{}{
		"name":             r.Name,
		"description":      r.Description,
		"enabled":          r.Enabled,
		"scheduleSeconds":  r.ScheduleSeconds,
		"dataViewId":       r.DataViewID,
		"query":            r.Query,
		"timeRangeMinutes": r.TimeRangeMinutes,
		"threshold":        r.Threshold,
		"comparator":       string(r.Comparator),
		"webhookUrl":       r.WebhookURL,
		"webhookBody":      r.WebhookBody,
	}
	if r.LastRunAt != nil {
		attrs["lastRunAt"] = r.LastRunAt.Format(time.RFC3339)
	}
	if r.LastStatus != "" {
		attrs["lastStatus"] = r.LastStatus
	}
	attrs["lastHitCount"] = r.LastHitCount
	if r.LastError != "" {
		attrs["lastError"] = r.LastError
	}
	if r.FiredAt != nil {
		attrs["firedAt"] = r.FiredAt.Format(time.RFC3339)
	}
	return attrs
}

func attrsToRule(id string, attrs map[string]interface{}) Rule {
	r := Rule{ID: id}
	if v, ok := attrs["name"].(string); ok {
		r.Name = v
	}
	if v, ok := attrs["description"].(string); ok {
		r.Description = v
	}
	if v, ok := attrs["enabled"].(bool); ok {
		r.Enabled = v
	}
	if v, ok := attrs["scheduleSeconds"].(float64); ok {
		r.ScheduleSeconds = int(v)
	}
	if v, ok := attrs["dataViewId"].(string); ok {
		r.DataViewID = v
	}
	if v, ok := attrs["query"].(string); ok {
		r.Query = v
	}
	if v, ok := attrs["timeRangeMinutes"].(float64); ok {
		r.TimeRangeMinutes = int(v)
	}
	if v, ok := attrs["threshold"].(float64); ok {
		r.Threshold = int(v)
	}
	if v, ok := attrs["comparator"].(string); ok {
		r.Comparator = Comparator(v)
	}
	if v, ok := attrs["webhookUrl"].(string); ok {
		r.WebhookURL = v
	}
	if v, ok := attrs["webhookBody"].(string); ok {
		r.WebhookBody = v
	}
	if v, ok := attrs["lastRunAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			r.LastRunAt = &t
		}
	}
	if v, ok := attrs["lastStatus"].(string); ok {
		r.LastStatus = v
	}
	if v, ok := attrs["lastHitCount"].(float64); ok {
		r.LastHitCount = int(v)
	}
	if v, ok := attrs["lastError"].(string); ok {
		r.LastError = v
	}
	if v, ok := attrs["firedAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			r.FiredAt = &t
		}
	}
	return r
}

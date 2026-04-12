// internal/security_solution/detection_engine.go
package security_solution

import (
	"fmt"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

const ruleSOType = "siem-detection-engine-rule"

// DetectionService manages detection rules via saved objects.
type DetectionService struct {
	store *savedobj.Store
}

func NewDetectionService(store *savedobj.Store) *DetectionService {
	return &DetectionService{store: store}
}

func (s *DetectionService) ListRules(namespace string) ([]DetectionRule, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: ruleSOType, PerPage: 500})
	if err != nil {
		return nil, err
	}
	rules := make([]DetectionRule, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		rules = append(rules, attrsToRule(obj.ID, obj.Attributes))
	}
	return rules, nil
}

func (s *DetectionService) GetRule(namespace, id string) (*DetectionRule, error) {
	obj, err := s.store.Get(namespace, ruleSOType, id)
	if err != nil {
		return nil, err
	}
	rule := attrsToRule(obj.ID, obj.Attributes)
	return &rule, nil
}

func (s *DetectionService) CreateRule(namespace string, rule *DetectionRule) (*DetectionRule, error) {
	now := time.Now().UTC()
	rule.CreatedAt = &now
	rule.UpdatedAt = &now

	obj := &savedobj.SavedObject{
		ID:         rule.ID,
		Type:       ruleSOType,
		Attributes: ruleToAttrs(rule),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	rule.ID = created.ID
	return rule, nil
}

func (s *DetectionService) UpdateRule(namespace string, rule *DetectionRule) (*DetectionRule, error) {
	now := time.Now().UTC()
	rule.UpdatedAt = &now

	obj := &savedobj.SavedObject{
		ID:         rule.ID,
		Type:       ruleSOType,
		Attributes: ruleToAttrs(rule),
	}
	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return rule, nil
}

func (s *DetectionService) DeleteRule(namespace, id string) error {
	return s.store.Delete(namespace, ruleSOType, id)
}

func (s *DetectionService) SetEnabled(namespace, id string, enabled bool) (*DetectionRule, error) {
	rule, err := s.GetRule(namespace, id)
	if err != nil {
		return nil, err
	}
	rule.Enabled = enabled
	return s.UpdateRule(namespace, rule)
}

// --- attribute conversion helpers ---

func ruleToAttrs(r *DetectionRule) map[string]interface{} {
	attrs := map[string]interface{}{
		"name":        r.Name,
		"description": r.Description,
		"enabled":     r.Enabled,
		"rule_id":     r.RuleID,
		"type":        string(r.Type),
		"query":       r.Query,
		"language":    r.Language,
		"index":       r.Index,
		"severity":    string(r.Severity),
		"risk_score":  r.RiskScore,
		"interval":    r.Interval,
		"tags":        r.Tags,
		"created_by":  r.CreatedBy,
		"updated_by":  r.UpdatedBy,
	}
	if r.CreatedAt != nil {
		attrs["created_at"] = r.CreatedAt.Format(time.RFC3339)
	}
	if r.UpdatedAt != nil {
		attrs["updated_at"] = r.UpdatedAt.Format(time.RFC3339)
	}
	if r.LastRunAt != nil {
		attrs["last_run_at"] = r.LastRunAt.Format(time.RFC3339)
	}
	if r.LastRunStatus != "" {
		attrs["last_run_status"] = r.LastRunStatus
	}
	if r.LastRunError != "" {
		attrs["last_run_error"] = r.LastRunError
	}
	return attrs
}

func attrsToRule(id string, attrs map[string]interface{}) DetectionRule {
	r := DetectionRule{ID: id}
	if v, ok := attrs["name"].(string); ok {
		r.Name = v
	}
	if v, ok := attrs["description"].(string); ok {
		r.Description = v
	}
	if v, ok := attrs["enabled"].(bool); ok {
		r.Enabled = v
	}
	if v, ok := attrs["rule_id"].(string); ok {
		r.RuleID = v
	}
	if v, ok := attrs["type"].(string); ok {
		r.Type = RuleType(v)
	}
	if v, ok := attrs["query"].(string); ok {
		r.Query = v
	}
	if v, ok := attrs["language"].(string); ok {
		r.Language = v
	}
	if v, ok := attrs["severity"].(string); ok {
		r.Severity = Severity(v)
	}
	if v, ok := attrs["risk_score"].(float64); ok {
		r.RiskScore = int(v)
	}
	if v, ok := attrs["interval"].(string); ok {
		r.Interval = v
	}
	if v, ok := attrs["created_by"].(string); ok {
		r.CreatedBy = v
	}
	if v, ok := attrs["updated_by"].(string); ok {
		r.UpdatedBy = v
	}
	if v, ok := attrs["created_at"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			r.CreatedAt = &t
		}
	}
	if v, ok := attrs["updated_at"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			r.UpdatedAt = &t
		}
	}
	if v, ok := attrs["last_run_at"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			r.LastRunAt = &t
		}
	}
	if v, ok := attrs["last_run_status"].(string); ok {
		r.LastRunStatus = v
	}
	if v, ok := attrs["last_run_error"].(string); ok {
		r.LastRunError = v
	}
	// index patterns
	if v, ok := attrs["index"].([]interface{}); ok {
		for _, item := range v {
			if s, ok := item.(string); ok {
				r.Index = append(r.Index, s)
			}
		}
	}
	// tags
	if v, ok := attrs["tags"].([]interface{}); ok {
		for _, item := range v {
			if s, ok := item.(string); ok {
				r.Tags = append(r.Tags, s)
			}
		}
	}
	return r
}

// validateRule checks required fields
func validateRule(r *DetectionRule) error {
	if r.Name == "" {
		return fmt.Errorf("rule name is required")
	}
	if r.Severity == "" {
		r.Severity = SeverityMedium
	}
	if r.Type == "" {
		r.Type = RuleTypeQuery
	}
	if r.Interval == "" {
		r.Interval = "5m"
	}
	return nil
}

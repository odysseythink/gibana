// internal/cases/service.go
package cases

import (
	"fmt"
	"sort"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

// ---------- Cases ----------

func (s *Service) List(namespace string) ([]Case, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "case", PerPage: 500})
	if err != nil {
		return nil, err
	}
	out := make([]Case, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		out = append(out, attrsToCase(obj.ID, obj.Attributes))
	}
	// Sort newest first
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.After(out[j].CreatedAt) })
	return out, nil
}

func (s *Service) Get(namespace, id string) (*Case, error) {
	obj, err := s.store.Get(namespace, "case", id)
	if err != nil {
		return nil, err
	}
	c := attrsToCase(obj.ID, obj.Attributes)
	return &c, nil
}

func (s *Service) Create(namespace, createdBy string, c *Case) (*Case, error) {
	if c.Title == "" {
		return nil, fmt.Errorf("title is required")
	}
	now := time.Now().UTC()
	c.CreatedAt = now
	c.UpdatedAt = now
	if c.Status == "" {
		c.Status = StatusOpen
	}
	if c.Severity == "" {
		c.Severity = SeverityMedium
	}
	if createdBy != "" {
		c.CreatedBy = createdBy
	}

	obj := &savedobj.SavedObject{
		ID:         c.ID,
		Type:       "case",
		Attributes: caseToAttrs(c),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	c.ID = created.ID
	return c, nil
}

func (s *Service) Update(namespace string, c *Case) (*Case, error) {
	// Load the existing record so we can preserve immutable fields (CreatedBy,
	// CreatedAt) regardless of what the client sends. This also gives us proper
	// 404 semantics: savedobj.Store.Update is a PUT _doc which would otherwise
	// create-or-overwrite an arbitrary ID.
	existing, err := s.Get(namespace, c.ID)
	if err != nil {
		return nil, err
	}
	c.CreatedBy = existing.CreatedBy
	c.CreatedAt = existing.CreatedAt

	c.UpdatedAt = time.Now().UTC()
	if c.Status == StatusClosed && c.ClosedAt == nil {
		now := time.Now().UTC()
		c.ClosedAt = &now
	}
	if c.Status != StatusClosed {
		c.ClosedAt = nil
	}

	obj := &savedobj.SavedObject{
		ID:         c.ID,
		Type:       "case",
		Attributes: caseToAttrs(c),
	}
	if _, err := s.store.Update(namespace, obj); err != nil {
		return nil, err
	}
	return c, nil
}

func (s *Service) Delete(namespace, id string) error {
	// Best-effort: delete comments first, then the case itself
	comments, _ := s.ListComments(namespace, id)
	for _, cm := range comments {
		_ = s.store.Delete(namespace, "case-comment", cm.ID)
	}
	return s.store.Delete(namespace, "case", id)
}

// ---------- Comments ----------

func (s *Service) ListComments(namespace, caseID string) ([]Comment, error) {
	// We use the built-in search endpoint (via Find) and then filter client-side
	// for caseId. Elastigo's term query on nested attributes is unreliable, so
	// fetching all `case-comment` entries for this space and filtering is the
	// most robust approach for MVP. Comment counts per space are expected to be
	// low (< 1000), so this is fine.
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "case-comment", PerPage: 1000})
	if err != nil {
		return nil, err
	}
	out := make([]Comment, 0)
	for _, obj := range result.SavedObjects {
		c := attrsToComment(obj.ID, obj.Attributes)
		if c.CaseID == caseID {
			out = append(out, c)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.Before(out[j].CreatedAt) })
	return out, nil
}

func (s *Service) AddComment(namespace, author string, cm *Comment) (*Comment, error) {
	if cm.CaseID == "" {
		return nil, fmt.Errorf("caseId is required")
	}
	if cm.Body == "" {
		return nil, fmt.Errorf("body is required")
	}
	cm.CreatedAt = time.Now().UTC()
	if author != "" {
		cm.Author = author
	}

	obj := &savedobj.SavedObject{
		ID:         cm.ID,
		Type:       "case-comment",
		Attributes: commentToAttrs(cm),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	cm.ID = created.ID

	// Touch the parent case updatedAt
	if parent, err := s.Get(namespace, cm.CaseID); err == nil && parent != nil {
		s.Update(namespace, parent) // best-effort
	}

	return cm, nil
}

func (s *Service) DeleteComment(namespace, commentID string) error {
	return s.store.Delete(namespace, "case-comment", commentID)
}

// ---------- Attribute marshalling ----------

func caseToAttrs(c *Case) map[string]interface{} {
	attrs := map[string]interface{}{
		"title":       c.Title,
		"description": c.Description,
		"status":      string(c.Status),
		"severity":    string(c.Severity),
		"tags":        c.Tags,
		"createdBy":   c.CreatedBy,
		"createdAt":   c.CreatedAt.Format(time.RFC3339),
		"updatedAt":   c.UpdatedAt.Format(time.RFC3339),
	}
	if c.ClosedAt != nil {
		attrs["closedAt"] = c.ClosedAt.Format(time.RFC3339)
	}
	return attrs
}

func attrsToCase(id string, attrs map[string]interface{}) Case {
	c := Case{ID: id}
	if v, ok := attrs["title"].(string); ok {
		c.Title = v
	}
	if v, ok := attrs["description"].(string); ok {
		c.Description = v
	}
	if v, ok := attrs["status"].(string); ok {
		c.Status = Status(v)
	}
	if v, ok := attrs["severity"].(string); ok {
		c.Severity = Severity(v)
	}
	if v, ok := attrs["tags"].([]interface{}); ok {
		for _, t := range v {
			c.Tags = append(c.Tags, fmt.Sprintf("%v", t))
		}
	}
	if v, ok := attrs["createdBy"].(string); ok {
		c.CreatedBy = v
	}
	if v, ok := attrs["createdAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			c.CreatedAt = t
		}
	}
	if v, ok := attrs["updatedAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			c.UpdatedAt = t
		}
	}
	if v, ok := attrs["closedAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			c.ClosedAt = &t
		}
	}
	return c
}

func commentToAttrs(c *Comment) map[string]interface{} {
	return map[string]interface{}{
		"caseId":    c.CaseID,
		"body":      c.Body,
		"author":    c.Author,
		"createdAt": c.CreatedAt.Format(time.RFC3339),
	}
}

func attrsToComment(id string, attrs map[string]interface{}) Comment {
	c := Comment{ID: id}
	if v, ok := attrs["caseId"].(string); ok {
		c.CaseID = v
	}
	if v, ok := attrs["body"].(string); ok {
		c.Body = v
	}
	if v, ok := attrs["author"].(string); ok {
		c.Author = v
	}
	if v, ok := attrs["createdAt"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			c.CreatedAt = t
		}
	}
	return c
}

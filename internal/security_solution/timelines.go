// internal/security_solution/timelines.go
package security_solution

import (
	"encoding/json"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

const timelineSOType = "siem-ui-timeline"

// TimelineService manages investigation timelines via saved objects.
type TimelineService struct {
	store *savedobj.Store
}

func NewTimelineService(store *savedobj.Store) *TimelineService {
	return &TimelineService{store: store}
}

func (s *TimelineService) ListTimelines(namespace string) ([]Timeline, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: timelineSOType, PerPage: 200})
	if err != nil {
		return nil, err
	}
	tls := make([]Timeline, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		tls = append(tls, attrsToTimeline(obj.ID, obj.Attributes))
	}
	return tls, nil
}

func (s *TimelineService) GetTimeline(namespace, id string) (*Timeline, error) {
	obj, err := s.store.Get(namespace, timelineSOType, id)
	if err != nil {
		return nil, err
	}
	tl := attrsToTimeline(obj.ID, obj.Attributes)
	return &tl, nil
}

func (s *TimelineService) CreateTimeline(namespace string, tl *Timeline) (*Timeline, error) {
	now := time.Now().UTC()
	tl.CreatedAt = &now
	tl.UpdatedAt = &now

	obj := &savedobj.SavedObject{
		ID:         tl.ID,
		Type:       timelineSOType,
		Attributes: timelineToAttrs(tl),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	tl.ID = created.ID
	return tl, nil
}

func (s *TimelineService) UpdateTimeline(namespace string, tl *Timeline) (*Timeline, error) {
	now := time.Now().UTC()
	tl.UpdatedAt = &now

	obj := &savedobj.SavedObject{
		ID:         tl.ID,
		Type:       timelineSOType,
		Attributes: timelineToAttrs(tl),
	}
	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return tl, nil
}

func (s *TimelineService) DeleteTimeline(namespace, id string) error {
	return s.store.Delete(namespace, timelineSOType, id)
}

// --- attribute helpers ---

func timelineToAttrs(tl *Timeline) map[string]interface{} {
	attrs := map[string]interface{}{
		"title":       tl.Title,
		"description": tl.Description,
		"notes":       tl.Notes,
		"created_by":  tl.CreatedBy,
	}
	if tl.CreatedAt != nil {
		attrs["created_at"] = tl.CreatedAt.Format(time.RFC3339)
	}
	if tl.UpdatedAt != nil {
		attrs["updated_at"] = tl.UpdatedAt.Format(time.RFC3339)
	}
	if len(tl.Columns) > 0 {
		b, _ := json.Marshal(tl.Columns)
		attrs["columns"] = string(b)
	}
	if len(tl.DataProviders) > 0 {
		b, _ := json.Marshal(tl.DataProviders)
		attrs["data_providers"] = string(b)
	}
	if tl.DateRange != nil {
		b, _ := json.Marshal(tl.DateRange)
		attrs["date_range"] = string(b)
	}
	return attrs
}

func attrsToTimeline(id string, attrs map[string]interface{}) Timeline {
	tl := Timeline{ID: id}
	if v, ok := attrs["title"].(string); ok {
		tl.Title = v
	}
	if v, ok := attrs["description"].(string); ok {
		tl.Description = v
	}
	if v, ok := attrs["notes"].(string); ok {
		tl.Notes = v
	}
	if v, ok := attrs["created_by"].(string); ok {
		tl.CreatedBy = v
	}
	if v, ok := attrs["created_at"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			tl.CreatedAt = &t
		}
	}
	if v, ok := attrs["updated_at"].(string); ok {
		if t, err := time.Parse(time.RFC3339, v); err == nil {
			tl.UpdatedAt = &t
		}
	}
	if v, ok := attrs["columns"].(string); ok && v != "" {
		json.Unmarshal([]byte(v), &tl.Columns)
	}
	if v, ok := attrs["data_providers"].(string); ok && v != "" {
		json.Unmarshal([]byte(v), &tl.DataProviders)
	}
	if v, ok := attrs["date_range"].(string); ok && v != "" {
		var dr DateRange
		if json.Unmarshal([]byte(v), &dr) == nil {
			tl.DateRange = &dr
		}
	}
	return tl
}

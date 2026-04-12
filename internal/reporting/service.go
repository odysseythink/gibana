// internal/reporting/service.go
package reporting

import (
	"context"
	"net/http"

	"github.com/google/uuid"
	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spacectx"
)

const objType = "reporting-job"

// Service manages reporting jobs via savedobj store.
type Service struct {
	store *savedobj.Store
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{
		store: savedobj.NewStore(esURL, client, esUser, esPass),
	}
}

// GenerateReport queues a new report job and returns it.
func (s *Service) GenerateReport(ctx context.Context, title, reportType, objectID string) (*ReportJob, error) {
	space := spacectx.FromContext(ctx)
	job := &ReportJob{
		ID:       uuid.New().String(),
		Title:    title,
		Type:     reportType,
		Status:   "pending",
		ObjectID: objectID,
	}
	attrs := map[string]interface{}{
		"title":    job.Title,
		"type":     job.Type,
		"status":   job.Status,
		"objectId": job.ObjectID,
	}
	so := &savedobj.SavedObject{
		ID:         job.ID,
		Type:       objType,
		Attributes: attrs,
	}
	created, err := s.store.Create(space, so)
	if err != nil {
		return nil, err
	}
	job.ID = created.ID
	job.CreatedAt = created.UpdatedAt
	job.UpdatedAt = created.UpdatedAt
	return job, nil
}

// ListJobs returns all reporting jobs in the current space.
func (s *Service) ListJobs(ctx context.Context) ([]ReportJob, error) {
	space := spacectx.FromContext(ctx)
	resp, err := s.store.Find(space, savedobj.FindOptions{
		Type:    objType,
		PerPage: 100,
	})
	if err != nil {
		return nil, err
	}
	jobs := make([]ReportJob, 0, len(resp.SavedObjects))
	for _, obj := range resp.SavedObjects {
		jobs = append(jobs, soToJob(obj))
	}
	return jobs, nil
}

// GetJob returns a single reporting job by ID.
func (s *Service) GetJob(ctx context.Context, id string) (*ReportJob, error) {
	space := spacectx.FromContext(ctx)
	obj, err := s.store.Get(space, objType, id)
	if err != nil {
		return nil, err
	}
	j := soToJob(*obj)
	return &j, nil
}

func soToJob(obj savedobj.SavedObject) ReportJob {
	job := ReportJob{
		ID:        obj.ID,
		UpdatedAt: obj.UpdatedAt,
		CreatedAt: obj.UpdatedAt,
	}
	if v, ok := obj.Attributes["title"].(string); ok {
		job.Title = v
	}
	if v, ok := obj.Attributes["type"].(string); ok {
		job.Type = v
	}
	if v, ok := obj.Attributes["status"].(string); ok {
		job.Status = v
	}
	if v, ok := obj.Attributes["objectId"].(string); ok {
		job.ObjectID = v
	}
	if v, ok := obj.Attributes["errorMsg"].(string); ok {
		job.ErrorMsg = v
	}
	return job
}

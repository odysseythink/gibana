// internal/reporting/handlers.go
package reporting

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/go-chi/chi/v5"
	httpx "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes reporting HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleGenerate handles POST /api/reporting/generate
func (h *Handlers) HandleGenerate(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Title    string `json:"title"`
		Type     string `json:"type"`
		ObjectID string `json:"object_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Type == "" {
		req.Type = "pdf"
	}
	job, err := h.svc.GenerateReport(r.Context(), req.Title, req.Type, req.ObjectID)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusAccepted, map[string]interface{}{"job": job})
}

// HandleListJobs handles GET /api/reporting/jobs
func (h *Handlers) HandleListJobs(w http.ResponseWriter, r *http.Request) {
	jobs, err := h.svc.ListJobs(r.Context())
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"jobs": jobs})
}

// HandleDownload handles GET /api/reporting/jobs/{id}/download
func (h *Handlers) HandleDownload(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	job, err := h.svc.GetJob(r.Context(), id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, "report job not found")
		return
	}
	// For now return a placeholder download. Real implementation would stream stored content.
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="report-%s.%s"`, job.ID, job.Type))
	w.Header().Set("Content-Type", "application/octet-stream")
	w.WriteHeader(http.StatusOK)
	fmt.Fprintf(w, "Report: %s (status: %s)", job.Title, job.Status)
}

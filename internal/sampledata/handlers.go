// internal/sampledata/handlers.go
package sampledata

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes Sample Data HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListDatasets handles GET /api/sample_data
func (h *Handlers) HandleListDatasets(w http.ResponseWriter, r *http.Request) {
	datasets, err := h.svc.ListDatasets()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, datasets)
}

// HandleInstallDataset handles POST /api/sample_data/{name}
func (h *Handlers) HandleInstallDataset(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.InstallDataset(name); err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"id":      name,
	})
}

// HandleRemoveDataset handles DELETE /api/sample_data/{name}
func (h *Handlers) HandleRemoveDataset(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.RemoveDataset(name); err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"success": true})
}

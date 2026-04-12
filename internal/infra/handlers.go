// internal/infra/handlers.go
package infra

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes infrastructure HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListHosts handles GET /api/infra/hosts
func (h *Handlers) HandleListHosts(w http.ResponseWriter, r *http.Request) {
	hosts, err := h.svc.ListHosts()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"hosts": hosts})
}

// HandleGetHostMetrics handles GET /api/infra/hosts/{id}/metrics
func (h *Handlers) HandleGetHostMetrics(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	metrics, err := h.svc.GetHostMetrics(id)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, metrics)
}

// internal/synthetics/handlers.go
package synthetics

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/spacectx"
)

// Handlers exposes Synthetics HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleList handles GET /api/synthetics/monitors
func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	monitors, err := h.svc.List(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"monitors": monitors})
}

// HandleCreate handles POST /api/synthetics/monitors
func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var m Monitor
	if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	created, err := h.svc.Create(space, &m)
	if err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

// HandleListResults handles GET /api/synthetics/monitors/{id}/results
func (h *Handlers) HandleListResults(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	results, err := h.svc.ListResults(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"results": results})
}

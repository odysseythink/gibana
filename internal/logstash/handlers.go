// internal/logstash/handlers.go
package logstash

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	httpx "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes Logstash management HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListPipelines handles GET /api/logstash/pipelines
func (h *Handlers) HandleListPipelines(w http.ResponseWriter, r *http.Request) {
	result, err := h.svc.ListPipelines()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, result)
}

// HandlePutPipeline handles PUT /api/logstash/pipelines/{id}
func (h *Handlers) HandlePutPipeline(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := h.svc.PutPipeline(id, body); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

// HandleDeletePipeline handles DELETE /api/logstash/pipelines/{id}
func (h *Handlers) HandleDeletePipeline(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.DeletePipeline(id); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

// internal/inference/handlers.go
package inference

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes Inference HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListEndpoints handles GET /api/inference/endpoints
func (h *Handlers) HandleListEndpoints(w http.ResponseWriter, r *http.Request) {
	result, status, err := h.svc.ListEndpoints()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleCreateEndpoint handles PUT /api/inference/endpoints/{taskType}/{id}
func (h *Handlers) HandleCreateEndpoint(w http.ResponseWriter, r *http.Request) {
	taskType := chi.URLParam(r, "taskType")
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	result, status, err := h.svc.CreateEndpoint(taskType, id, body)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

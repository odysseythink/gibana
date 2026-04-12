package transforms

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

func (h *Handlers) HandleListTransforms(w http.ResponseWriter, r *http.Request) {
	transforms, err := h.svc.ListTransforms()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"transforms": transforms})
}

func (h *Handlers) HandlePutTransform(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if err := h.svc.PutTransform(id, body); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleDeleteTransform(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.DeleteTransform(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleStartTransform(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.StartTransform(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleStopTransform(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.StopTransform(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

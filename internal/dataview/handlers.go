// internal/dataview/handlers.go
package dataview

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/spacectx"
)

type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	views, err := h.svc.List(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"data_view": views})
}

func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var req struct {
		DataView DataView `json:"data_view"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	created, err := h.svc.Create(space, &req.DataView)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"data_view": created})
}

func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	dv, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"data_view": dv})
}

func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var req struct {
		DataView DataView `json:"data_view"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	req.DataView.ID = id

	updated, err := h.svc.Update(space, &req.DataView)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"data_view": updated})
}

func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.svc.Delete(space, id); err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

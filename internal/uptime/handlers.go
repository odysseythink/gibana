// internal/uptime/handlers.go
package uptime

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/spacectx"
)

type Handlers struct {
	svc       *Service
	scheduler *Scheduler
}

func NewHandlers(svc *Service, scheduler *Scheduler) *Handlers {
	return &Handlers{svc: svc, scheduler: scheduler}
}

func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	monitors, err := h.svc.List(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"monitors": monitors})
}

func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	m, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, m)
}

func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var m Monitor
	if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	created, err := h.svc.Create(space, &m)
	if err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var m Monitor
	if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	m.ID = id
	updated, err := h.svc.Update(space, &m)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.svc.Delete(space, id); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

func (h *Handlers) HandleRunNow(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	m, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	h.scheduler.ExecuteMonitor(space, m)
	updated, _ := h.svc.Get(space, id)
	if updated == nil {
		updated = m
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

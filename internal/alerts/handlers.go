// internal/alerts/handlers.go
package alerts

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
	rules, err := h.svc.List(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"rules": rules})
}

func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	rule, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, rule)
}

func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var rule Rule
	if err := json.NewDecoder(r.Body).Decode(&rule); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	created, err := h.svc.Create(space, &rule)
	if err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var rule Rule
	if err := json.NewDecoder(r.Body).Decode(&rule); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	rule.ID = id
	updated, err := h.svc.Update(space, &rule)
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

// HandleRunNow triggers immediate execution of a rule, bypassing the schedule.
func (h *Handlers) HandleRunNow(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	rule, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	// Force-run via scheduler (bypasses IsDue check)
	h.scheduler.ExecuteRule(space, rule)
	// Re-fetch to get updated state
	updated, _ := h.svc.Get(space, id)
	if updated == nil {
		updated = rule
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

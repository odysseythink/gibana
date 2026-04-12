// internal/security_solution/handlers.go
package security_solution

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/spacectx"
)

// Handlers exposes HTTP endpoints for detection engine and signals.
type Handlers struct {
	detection *DetectionService
	signals   *SignalsService
	timelines *TimelineService
}

func NewHandlers(detection *DetectionService, signals *SignalsService, timelines *TimelineService) *Handlers {
	return &Handlers{
		detection: detection,
		signals:   signals,
		timelines: timelines,
	}
}

// --- Detection Rules ---

func (h *Handlers) HandleListRules(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	rules, err := h.detection.ListRules(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"rules": rules, "total": len(rules)})
}

func (h *Handlers) HandleGetRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	rule, err := h.detection.GetRule(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, rule)
}

func (h *Handlers) HandleCreateRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var rule DetectionRule
	if err := json.NewDecoder(r.Body).Decode(&rule); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if err := validateRule(&rule); err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	created, err := h.detection.CreateRule(space, &rule)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleUpdateRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var rule DetectionRule
	if err := json.NewDecoder(r.Body).Decode(&rule); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	rule.ID = id
	updated, err := h.detection.UpdateRule(space, &rule)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

func (h *Handlers) HandleDeleteRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.detection.DeleteRule(space, id); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

func (h *Handlers) HandleEnableRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	rule, err := h.detection.SetEnabled(space, id, true)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, rule)
}

func (h *Handlers) HandleDisableRule(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	rule, err := h.detection.SetEnabled(space, id, false)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, rule)
}

// --- Signals ---

func (h *Handlers) HandleListSignals(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	status := SignalStatus(q.Get("status"))
	from := q.Get("from")
	to := q.Get("to")
	page := 1
	perPage := 20

	signals, total, err := h.signals.ListSignals(status, from, to, page, perPage)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"signals": signals,
		"total":   total,
		"page":    page,
		"perPage": perPage,
	})
}

func (h *Handlers) HandleUpdateSignalStatus(w http.ResponseWriter, r *http.Request) {
	var body struct {
		IDs    []string    `json:"ids"`
		Status SignalStatus `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if len(body.IDs) == 0 {
		srv.RespondError(w, http.StatusBadRequest, "ids required")
		return
	}
	if err := h.signals.UpdateSignalStatus(body.IDs, body.Status); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"updated": len(body.IDs)})
}

// --- Timelines ---

func (h *Handlers) HandleListTimelines(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	timelines, err := h.timelines.ListTimelines(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"timelines": timelines, "total": len(timelines)})
}

func (h *Handlers) HandleGetTimeline(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	tl, err := h.timelines.GetTimeline(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, tl)
}

func (h *Handlers) HandleCreateTimeline(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var tl Timeline
	if err := json.NewDecoder(r.Body).Decode(&tl); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	created, err := h.timelines.CreateTimeline(space, &tl)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleUpdateTimeline(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var tl Timeline
	if err := json.NewDecoder(r.Body).Decode(&tl); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	tl.ID = id
	updated, err := h.timelines.UpdateTimeline(space, &tl)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

func (h *Handlers) HandleDeleteTimeline(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.timelines.DeleteTimeline(space, id); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

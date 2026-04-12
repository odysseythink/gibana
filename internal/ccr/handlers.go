package ccr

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

func (h *Handlers) HandleListFollowerIndices(w http.ResponseWriter, r *http.Request) {
	indices, err := h.svc.ListFollowerIndices()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"follower_indices": indices})
}

func (h *Handlers) HandleCreateFollowerIndex(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	var req CreateFollowerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	req.Name = name
	if err := h.svc.CreateFollowerIndex(&req); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandlePauseFollowerIndex(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.PauseFollowerIndex(name); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleResumeFollowerIndex(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.ResumeFollowerIndex(name); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleListAutoFollowPatterns(w http.ResponseWriter, r *http.Request) {
	patterns, err := h.svc.ListAutoFollowPatterns()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"auto_follow_patterns": patterns})
}

func (h *Handlers) HandlePutAutoFollowPattern(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	var afp AutoFollowPattern
	if err := json.NewDecoder(r.Body).Decode(&afp); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	afp.Name = name
	if err := h.svc.PutAutoFollowPattern(name, &afp); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

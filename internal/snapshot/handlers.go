package snapshot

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

func (h *Handlers) HandleListRepositories(w http.ResponseWriter, r *http.Request) {
	repos, err := h.svc.ListRepositories()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"repositories": repos})
}

func (h *Handlers) HandlePutRepository(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	var repo Repository
	if err := json.NewDecoder(r.Body).Decode(&repo); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	repo.Name = name
	if err := h.svc.PutRepository(name, &repo); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true, "name": name})
}

func (h *Handlers) HandleDeleteRepository(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.DeleteRepository(name); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleListSnapshots(w http.ResponseWriter, r *http.Request) {
	snaps, err := h.svc.ListSnapshots()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"snapshots": snaps})
}

func (h *Handlers) HandleCreateSnapshot(w http.ResponseWriter, r *http.Request) {
	var req CreateSnapshotRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if req.Repository == "" || req.Snapshot == "" {
		srv.RespondError(w, http.StatusBadRequest, "repository and snapshot are required")
		return
	}
	if err := h.svc.CreateSnapshot(&req); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusAccepted, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleRestoreSnapshot(w http.ResponseWriter, r *http.Request) {
	var req RestoreRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if req.Repository == "" || req.Snapshot == "" {
		srv.RespondError(w, http.StatusBadRequest, "repository and snapshot are required")
		return
	}
	if err := h.svc.RestoreSnapshot(&req); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusAccepted, map[string]interface{}{"acknowledged": true})
}

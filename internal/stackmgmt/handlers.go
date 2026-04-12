// internal/stackmgmt/handlers.go
package stackmgmt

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

func (h *Handlers) HandleListUsers(w http.ResponseWriter, r *http.Request) {
	users, err := h.svc.ListUsers()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"users": users})
}

func (h *Handlers) HandlePutUser(w http.ResponseWriter, r *http.Request) {
	username := chi.URLParam(r, "username")
	var req CreateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	req.Username = username
	if err := h.svc.CreateOrUpdateUser(&req); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"created": true, "username": username})
}

func (h *Handlers) HandleDeleteUser(w http.ResponseWriter, r *http.Request) {
	username := chi.URLParam(r, "username")
	if err := h.svc.DeleteUser(username); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"deleted": true})
}

func (h *Handlers) HandleListRoles(w http.ResponseWriter, r *http.Request) {
	roles, err := h.svc.ListRoles()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"roles": roles})
}

func (h *Handlers) HandleClusterHealth(w http.ResponseWriter, r *http.Request) {
	health, err := h.svc.ClusterHealth()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, health)
}

func (h *Handlers) HandleListNodes(w http.ResponseWriter, r *http.Request) {
	nodes, err := h.svc.ListNodes()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"nodes": nodes})
}

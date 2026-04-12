package remoteclusters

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

func (h *Handlers) HandleListRemoteClusters(w http.ResponseWriter, r *http.Request) {
	clusters, err := h.svc.ListRemoteClusters()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"remote_clusters": clusters})
}

func (h *Handlers) HandlePutRemoteCluster(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	var rc RemoteCluster
	if err := json.NewDecoder(r.Body).Decode(&rc); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	rc.Name = name
	if err := h.svc.PutRemoteCluster(name, &rc); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true, "name": name})
}

func (h *Handlers) HandleDeleteRemoteCluster(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	if err := h.svc.DeleteRemoteCluster(name); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

// internal/monitoring_full/handlers.go
package monitoring_full

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	httpx "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes monitoring HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListClusters handles GET /api/monitoring/v1/clusters
func (h *Handlers) HandleListClusters(w http.ResponseWriter, r *http.Request) {
	clusters, err := h.svc.ListClusters()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"clusters": clusters})
}

// HandleListESNodes handles GET /api/monitoring/v1/clusters/{id}/elasticsearch/nodes
func (h *Handlers) HandleListESNodes(w http.ResponseWriter, r *http.Request) {
	_ = chi.URLParam(r, "id")
	nodes, err := h.svc.ListESNodes()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"nodes": nodes})
}

// HandleListKibanaInstances handles GET /api/monitoring/v1/clusters/{id}/kibana/instances
func (h *Handlers) HandleListKibanaInstances(w http.ResponseWriter, r *http.Request) {
	_ = chi.URLParam(r, "id")
	instances, err := h.svc.ListKibanaInstances()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"kibana": instances})
}

// HandleListLogstashNodes handles GET /api/monitoring/v1/clusters/{id}/logstash/nodes
func (h *Handlers) HandleListLogstashNodes(w http.ResponseWriter, r *http.Request) {
	_ = chi.URLParam(r, "id")
	nodes, err := h.svc.ListLogstashNodes()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"logstash": nodes})
}

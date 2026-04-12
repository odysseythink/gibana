// internal/fleet/handlers.go
package fleet

import (
	"encoding/json"
	"net/http"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes Fleet HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListAgents handles GET /api/fleet/agents
func (h *Handlers) HandleListAgents(w http.ResponseWriter, r *http.Request) {
	agents, err := h.svc.ListAgents()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"items": agents,
		"total": len(agents),
	})
}

// HandleListAgentPolicies handles GET /api/fleet/agent_policies
func (h *Handlers) HandleListAgentPolicies(w http.ResponseWriter, r *http.Request) {
	policies, err := h.svc.ListAgentPolicies()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"items": policies,
		"total": len(policies),
	})
}

// HandleCreateAgentPolicy handles POST /api/fleet/agent_policies
func (h *Handlers) HandleCreateAgentPolicy(w http.ResponseWriter, r *http.Request) {
	var policy AgentPolicy
	if err := json.NewDecoder(r.Body).Decode(&policy); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	created, err := h.svc.CreateAgentPolicy(policy)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"item": created})
}

// HandleListEnrollmentKeys handles GET /api/fleet/enrollment_api_keys
func (h *Handlers) HandleListEnrollmentKeys(w http.ResponseWriter, r *http.Request) {
	keys, err := h.svc.ListEnrollmentKeys()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"items": keys,
		"total": len(keys),
	})
}

// HandleCreateEnrollmentKey handles POST /api/fleet/enrollment_api_keys
func (h *Handlers) HandleCreateEnrollmentKey(w http.ResponseWriter, r *http.Request) {
	var key EnrollmentAPIKey
	if err := json.NewDecoder(r.Body).Decode(&key); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	created, err := h.svc.CreateEnrollmentKey(key)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"item": created})
}

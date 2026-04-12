// internal/upgrade/handlers.go
package upgrade

import (
	"net/http"

	httpx "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes upgrade assistant HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleGetStatus handles GET /api/upgrade_assistant/status
func (h *Handlers) HandleGetStatus(w http.ResponseWriter, r *http.Request) {
	status, err := h.svc.GetStatus()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, status)
}

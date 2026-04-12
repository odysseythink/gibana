// internal/licensing/handlers.go
package licensing

import (
	"net/http"

	httpx "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes licensing HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleGetInfo handles GET /api/licensing/info
func (h *Handlers) HandleGetInfo(w http.ResponseWriter, r *http.Request) {
	info, err := h.svc.GetLicense()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, info)
}

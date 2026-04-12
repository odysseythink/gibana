// internal/apm/handlers.go
package apm

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes APM HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListServices handles GET /api/apm/services
func (h *Handlers) HandleListServices(w http.ResponseWriter, r *http.Request) {
	services, err := h.svc.ListServices()
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"services": services})
}

// HandleListTransactions handles GET /api/apm/services/{name}/transactions
func (h *Handlers) HandleListTransactions(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	txns, err := h.svc.ListTransactions(name)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"transactions": txns})
}

// HandleListErrors handles GET /api/apm/services/{name}/errors
func (h *Handlers) HandleListErrors(w http.ResponseWriter, r *http.Request) {
	name := chi.URLParam(r, "name")
	errs, err := h.svc.ListErrors(name)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"errors": errs})
}

// HandleGetTrace handles GET /api/apm/traces/{traceId}
func (h *Handlers) HandleGetTrace(w http.ResponseWriter, r *http.Request) {
	traceID := chi.URLParam(r, "traceId")
	trace, err := h.svc.GetTrace(traceID)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, trace)
}

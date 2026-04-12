package reindex

import (
	"encoding/json"
	"net/http"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

func (h *Handlers) HandleReindex(w http.ResponseWriter, r *http.Request) {
	var req ReindexRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if req.SourceIndex == "" || req.DestIndex == "" {
		srv.RespondError(w, http.StatusBadRequest, "source_index and dest_index are required")
		return
	}
	result, err := h.svc.Reindex(&req)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, result)
}

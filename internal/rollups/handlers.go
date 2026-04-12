package rollups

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

func (h *Handlers) HandleListJobs(w http.ResponseWriter, r *http.Request) {
	jobs, err := h.svc.ListJobs()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"jobs": jobs})
}

func (h *Handlers) HandlePutJob(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if err := h.svc.PutJob(id, body); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleDeleteJob(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.DeleteJob(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleStartJob(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.StartJob(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

func (h *Handlers) HandleStopJob(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.svc.StopJob(id); err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"acknowledged": true})
}

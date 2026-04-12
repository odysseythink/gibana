// internal/ml/handlers.go
package ml

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers exposes ML HTTP endpoints.
type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListAnomalyDetectors handles GET /api/ml/anomaly_detectors
func (h *Handlers) HandleListAnomalyDetectors(w http.ResponseWriter, r *http.Request) {
	result, status, err := h.svc.ListAnomalyDetectors()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleCreateAnomalyDetector handles PUT /api/ml/anomaly_detectors/{id}
func (h *Handlers) HandleCreateAnomalyDetector(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	result, status, err := h.svc.CreateAnomalyDetector(id, body)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleOpenAnomalyDetector handles POST /api/ml/anomaly_detectors/{id}/_open
func (h *Handlers) HandleOpenAnomalyDetector(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	result, status, err := h.svc.OpenAnomalyDetector(id)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleCloseAnomalyDetector handles POST /api/ml/anomaly_detectors/{id}/_close
func (h *Handlers) HandleCloseAnomalyDetector(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	result, status, err := h.svc.CloseAnomalyDetector(id)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleListDataFrameAnalytics handles GET /api/ml/data_frame/analytics
func (h *Handlers) HandleListDataFrameAnalytics(w http.ResponseWriter, r *http.Request) {
	result, status, err := h.svc.ListDataFrameAnalytics()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleCreateDataFrameAnalytics handles PUT /api/ml/data_frame/analytics/{id}
func (h *Handlers) HandleCreateDataFrameAnalytics(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	result, status, err := h.svc.CreateDataFrameAnalytics(id, body)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

// HandleListTrainedModels handles GET /api/ml/trained_models
func (h *Handlers) HandleListTrainedModels(w http.ResponseWriter, r *http.Request) {
	result, status, err := h.svc.ListTrainedModels()
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	srv.RespondJSON(w, status, result)
}

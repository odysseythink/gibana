// internal/search_synonyms/handlers.go
package search_synonyms

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers provides HTTP handlers that proxy to ES _synonyms API.
type Handlers struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewHandlers(esURL string, client *http.Client, esUser, esPass string) *Handlers {
	return &Handlers{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

func (h *Handlers) do(req *http.Request) (*http.Response, error) {
	if h.esUser != "" {
		req.SetBasicAuth(h.esUser, h.esPass)
	}
	req.Header.Set("Content-Type", "application/json")
	return h.client.Do(req)
}

// HandleListSets proxies GET /api/search/synonyms → ES GET /_synonyms
func (h *Handlers) HandleListSets(w http.ResponseWriter, r *http.Request) {
	url := fmt.Sprintf("%s/_synonyms", h.esURL)
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	resp, err := h.do(req)
	if err != nil {
		srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"results": []interface{}{}})
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		var errBody map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errBody)
		srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"results": []interface{}{}})
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandleGetSet proxies GET /api/search/synonyms/{set_id} → ES GET /_synonyms/{set_id}
func (h *Handlers) HandleGetSet(w http.ResponseWriter, r *http.Request) {
	setID := chi.URLParam(r, "set_id")
	url := fmt.Sprintf("%s/_synonyms/%s", h.esURL, setID)
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	resp, err := h.do(req)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandlePutSet proxies PUT /api/search/synonyms/{set_id} → ES PUT /_synonyms/{set_id}
func (h *Handlers) HandlePutSet(w http.ResponseWriter, r *http.Request) {
	setID := chi.URLParam(r, "set_id")
	url := fmt.Sprintf("%s/_synonyms/%s", h.esURL, setID)
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodPut, url, r.Body)
	resp, err := h.do(req)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandleDeleteSet proxies DELETE /api/search/synonyms/{set_id} → ES DELETE /_synonyms/{set_id}
func (h *Handlers) HandleDeleteSet(w http.ResponseWriter, r *http.Request) {
	setID := chi.URLParam(r, "set_id")
	url := fmt.Sprintf("%s/_synonyms/%s", h.esURL, setID)
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodDelete, url, nil)
	resp, err := h.do(req)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

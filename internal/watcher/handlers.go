// internal/watcher/handlers.go
package watcher

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/odysseythink/gibana/internal/httpx"
)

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
	return h.client.Do(req)
}

// HandleList proxies GET _watcher/_query/watches.
func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	url := fmt.Sprintf("%s/_watcher/_query/watches", h.esURL)
	req, _ := http.NewRequest(http.MethodGet, url, nil)
	resp, err := h.do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, fmt.Sprintf("ES unreachable: %v", err))
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandlePut proxies PUT _watcher/watch/{id}.
func (h *Handlers) HandlePut(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	body, _ := io.ReadAll(r.Body)
	url := fmt.Sprintf("%s/_watcher/watch/%s", h.esURL, id)
	req, _ := http.NewRequest(http.MethodPut, url, bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	resp, err := h.do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, fmt.Sprintf("ES unreachable: %v", err))
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandleDelete proxies DELETE _watcher/watch/{id}.
func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	url := fmt.Sprintf("%s/_watcher/watch/%s", h.esURL, id)
	req, _ := http.NewRequest(http.MethodDelete, url, nil)
	resp, err := h.do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, fmt.Sprintf("ES unreachable: %v", err))
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandleHistory proxies a search of .watcher-history* for a given watch.
func (h *Handlers) HandleHistory(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	query := map[string]interface{}{
		"query": map[string]interface{}{
			"term": map[string]interface{}{
				"watch_id": id,
			},
		},
		"sort": []map[string]interface{}{
			{"trigger_event.triggered_time": map[string]interface{}{"order": "desc"}},
		},
		"size": 50,
	}
	data, _ := json.Marshal(query)
	url := fmt.Sprintf("%s/.watcher-history*/_search", h.esURL)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")
	resp, err := h.do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, fmt.Sprintf("ES unreachable: %v", err))
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// HandleExecute proxies POST _watcher/watch/{id}/_execute.
func (h *Handlers) HandleExecute(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	body, _ := io.ReadAll(r.Body)
	url := fmt.Sprintf("%s/_watcher/watch/%s/_execute", h.esURL, id)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	resp, err := h.do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, fmt.Sprintf("ES unreachable: %v", err))
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// internal/search_rules/handlers.go
package search_rules

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
)

// Handlers provides HTTP handlers that proxy to ES _query_rules API.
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

// HandleGetRuleset proxies GET /api/search/query_rules/{ruleset_id} → ES GET /_query_rules/{ruleset_id}
func (h *Handlers) HandleGetRuleset(w http.ResponseWriter, r *http.Request) {
	rulesetID := chi.URLParam(r, "ruleset_id")
	url := fmt.Sprintf("%s/_query_rules/%s", h.esURL, rulesetID)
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

// HandlePutRuleset proxies PUT /api/search/query_rules/{ruleset_id} → ES PUT /_query_rules/{ruleset_id}
func (h *Handlers) HandlePutRuleset(w http.ResponseWriter, r *http.Request) {
	rulesetID := chi.URLParam(r, "ruleset_id")
	url := fmt.Sprintf("%s/_query_rules/%s", h.esURL, rulesetID)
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

// HandleDeleteRuleset proxies DELETE /api/search/query_rules/{ruleset_id} → ES DELETE /_query_rules/{ruleset_id}
func (h *Handlers) HandleDeleteRuleset(w http.ResponseWriter, r *http.Request) {
	rulesetID := chi.URLParam(r, "ruleset_id")
	url := fmt.Sprintf("%s/_query_rules/%s", h.esURL, rulesetID)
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

// HandleListRulesets proxies GET /api/search/query_rules → ES GET /_query_rules
func (h *Handlers) HandleListRulesets(w http.ResponseWriter, r *http.Request) {
	url := fmt.Sprintf("%s/_query_rules", h.esURL)
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	resp, err := h.do(req)
	if err != nil {
		// Return empty list when ES doesn't support query rules
		srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"rulesets": []interface{}{}})
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		var errBody map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errBody)
		srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"rulesets": []interface{}{}})
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

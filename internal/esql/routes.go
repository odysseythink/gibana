// internal/esql/routes.go
package esql

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

// esqlQueryRequest is the body accepted by the ES|QL query endpoint.
type esqlQueryRequest struct {
	Query  string                 `json:"query"`
	Params map[string]interface{} `json:"params,omitempty"`
}

// NewQueryHandler returns an http.HandlerFunc that proxies ES|QL queries to
// Elasticsearch's POST /_query endpoint.
func NewQueryHandler(esURL string, client *http.Client, esUser, esPass string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req esqlQueryRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			srv.RespondError(w, http.StatusBadRequest, "invalid request body")
			return
		}
		if strings.TrimSpace(req.Query) == "" {
			srv.RespondError(w, http.StatusBadRequest, "query is required")
			return
		}

		// Build the ES _query payload.
		payload := map[string]interface{}{
			"query": req.Query,
		}
		if req.Params != nil {
			payload["params"] = req.Params
		}
		data, _ := json.Marshal(payload)

		esReq, err := http.NewRequestWithContext(r.Context(), http.MethodPost,
			esURL+"/_query", strings.NewReader(string(data)))
		if err != nil {
			srv.RespondError(w, http.StatusInternalServerError, fmt.Sprintf("build request: %v", err))
			return
		}
		esReq.Header.Set("Content-Type", "application/vnd.elasticsearch+json;compatible-with=8")
		if esUser != "" {
			esReq.SetBasicAuth(esUser, esPass)
		}

		esResp, err := client.Do(esReq)
		if err != nil {
			srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("elasticsearch unreachable: %v", err))
			return
		}
		defer esResp.Body.Close()

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(esResp.StatusCode)
		io.Copy(w, esResp.Body)
	}
}

// NewSourcesHandler returns an http.HandlerFunc that retrieves the list of
// available index patterns / data sources from Elasticsearch.
func NewSourcesHandler(esURL string, client *http.Client, esUser, esPass string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		esReq, err := http.NewRequestWithContext(r.Context(), http.MethodGet,
			esURL+"/_cat/indices?format=json&h=index", nil)
		if err != nil {
			srv.RespondError(w, http.StatusInternalServerError, fmt.Sprintf("build request: %v", err))
			return
		}
		if esUser != "" {
			esReq.SetBasicAuth(esUser, esPass)
		}

		esResp, err := client.Do(esReq)
		if err != nil {
			srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("elasticsearch unreachable: %v", err))
			return
		}
		defer esResp.Body.Close()

		// Parse the cat indices response and reshape into {sources: ["index1", ...]}
		var indices []struct {
			Index string `json:"index"`
		}
		if err := json.NewDecoder(esResp.Body).Decode(&indices); err != nil {
			srv.RespondError(w, http.StatusBadGateway, "invalid response from elasticsearch")
			return
		}

		sources := make([]string, 0, len(indices))
		for _, idx := range indices {
			if !strings.HasPrefix(idx.Index, ".") {
				sources = append(sources, idx.Index)
			}
		}

		srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"sources": sources})
	}
}

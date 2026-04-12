// internal/proxy/proxy.go
package proxy

import (
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

var blockedPaths = []string{
	"/_shutdown",
	"/_cluster/voting_config_exclusions",
}

type Proxy struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func New(esURL string, client *http.Client, esUser, esPass string) *Proxy {
	return &Proxy{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

// do sends a request with Basic Auth attached when credentials are configured.
// Per spec, the proxy forwards using the operator-configured ES creds so
// Elastigo's own RBAC (via the user's session) can be enforced in a later phase.
func (p *Proxy) do(req *http.Request) (*http.Response, error) {
	if p.esUser != "" {
		req.SetBasicAuth(p.esUser, p.esPass)
	}
	return p.client.Do(req)
}

type searchRequest struct {
	Index string                 `json:"index"`
	Body  map[string]interface{} `json:"body"`
}

func (p *Proxy) HandleSearch(w http.ResponseWriter, r *http.Request) {
	var req searchRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	data, _ := json.Marshal(req.Body)
	url := fmt.Sprintf("%s/%s/_search", p.esURL, req.Index)
	esReq, _ := http.NewRequest(http.MethodPost, url, strings.NewReader(string(data)))
	esReq.Header.Set("Content-Type", "application/json")

	esResp, err := p.do(esReq)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("Elastigo unreachable: %v", err))
		return
	}
	defer esResp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(esResp.StatusCode)
	io.Copy(w, esResp.Body)
}

func (p *Proxy) HandleFieldCaps(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Index string `json:"index"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	url := fmt.Sprintf("%s/%s/_field_caps?fields=*", p.esURL, req.Index)
	fcReq, _ := http.NewRequest(http.MethodGet, url, nil)
	esResp, err := p.do(fcReq)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("Elastigo unreachable: %v", err))
		return
	}
	defer esResp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(esResp.StatusCode)
	io.Copy(w, esResp.Body)
}

type consoleRequest struct {
	Method string `json:"method"`
	Path   string `json:"path"`
	Body   string `json:"body"`
}

func (p *Proxy) HandleConsole(w http.ResponseWriter, r *http.Request) {
	var req consoleRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	for _, blocked := range blockedPaths {
		if strings.HasPrefix(req.Path, blocked) {
			srv.RespondError(w, http.StatusForbidden, fmt.Sprintf("Path %s is blocked", req.Path))
			return
		}
	}

	slog.Info("console proxy", "method", req.Method, "path", req.Path)

	url := p.esURL + req.Path
	var bodyReader io.Reader
	if req.Body != "" {
		bodyReader = strings.NewReader(req.Body)
	}

	esReq, _ := http.NewRequest(req.Method, url, bodyReader)
	esReq.Header.Set("Content-Type", "application/json")

	esResp, err := p.do(esReq)
	if err != nil {
		srv.RespondError(w, http.StatusBadGateway, fmt.Sprintf("Elastigo unreachable: %v", err))
		return
	}
	defer esResp.Body.Close()

	w.Header().Set("Content-Type", esResp.Header.Get("Content-Type"))
	w.WriteHeader(esResp.StatusCode)
	io.Copy(w, esResp.Body)
}

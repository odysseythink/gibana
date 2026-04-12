// internal/status/status.go
package status

import (
	"net/http"

	srv "github.com/odysseythink/gibana/internal/httpx"
)

const Version = "0.1.0"

type StatusResponse struct {
	Status  StatusInfo  `json:"status"`
	Version VersionInfo `json:"version"`
	Name    string      `json:"name"`
}

type StatusInfo struct {
	Overall OverallStatus `json:"overall"`
}

type OverallStatus struct {
	Level   string `json:"level"`
	Summary string `json:"summary"`
}

type VersionInfo struct {
	Number string `json:"number"`
}

func NewHandler(esURL string, esClient *http.Client, esUser, esPass string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		level := "available"
		summary := "All services are available"

		if esClient != nil {
			req, _ := http.NewRequest(http.MethodGet, esURL, nil)
			if esUser != "" {
				req.SetBasicAuth(esUser, esPass)
			}
			resp, err := esClient.Do(req)
			if err != nil || resp.StatusCode >= 400 {
				level = "critical"
				summary = "Elastigo is not reachable"
			} else {
				resp.Body.Close()
			}
		}

		srv.RespondJSON(w, http.StatusOK, StatusResponse{
			Status: StatusInfo{
				Overall: OverallStatus{Level: level, Summary: summary},
			},
			Version: VersionInfo{Number: Version},
			Name:    "gibana",
		})
	}
}

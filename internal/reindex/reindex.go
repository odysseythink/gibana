package reindex

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

func (s *Service) do(method, path string, body []byte) (*http.Response, error) {
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequest(method, s.esURL+path, reader)
	if err != nil {
		return nil, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	req.Header.Set("Accept", "application/json")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	return s.client.Do(req)
}

type ReindexRequest struct {
	SourceIndex string                 `json:"source_index"`
	DestIndex   string                 `json:"dest_index"`
	Query       map[string]interface{} `json:"query,omitempty"`
}

type ReindexResponse struct {
	Total   int `json:"total"`
	Created int `json:"created"`
	Updated int `json:"updated"`
	Deleted int `json:"deleted"`
	Batches int `json:"batches"`
	Failures []interface{} `json:"failures,omitempty"`
}

func (s *Service) Reindex(req *ReindexRequest) (*ReindexResponse, error) {
	esReq := map[string]interface{}{
		"source": map[string]interface{}{
			"index": req.SourceIndex,
		},
		"dest": map[string]interface{}{
			"index": req.DestIndex,
		},
	}
	if req.Query != nil {
		source := esReq["source"].(map[string]interface{})
		source["query"] = req.Query
	}
	data, _ := json.Marshal(esReq)
	resp, err := s.do(http.MethodPost, "/_reindex", data)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var result ReindexResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("parsing _reindex response: %w", err)
	}
	return &result, nil
}

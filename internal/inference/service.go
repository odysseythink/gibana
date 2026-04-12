// internal/inference/service.go
package inference

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// Service proxies Inference API calls to Elasticsearch.
type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

func (s *Service) do(method, path string, body interface{}) (map[string]interface{}, int, error) {
	var reqBody io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return nil, 0, err
		}
		reqBody = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, s.esURL+path, reqBody)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return nil, 0, fmt.Errorf("elasticsearch unreachable: %w", err)
	}
	defer resp.Body.Close()
	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)
	return result, resp.StatusCode, nil
}

// ListEndpoints returns all inference endpoints.
func (s *Service) ListEndpoints() (map[string]interface{}, int, error) {
	return s.do("GET", "/_inference", nil)
}

// CreateEndpoint creates an inference endpoint.
func (s *Service) CreateEndpoint(taskType, inferenceID string, body map[string]interface{}) (map[string]interface{}, int, error) {
	path := "/_inference/" + taskType + "/" + inferenceID
	return s.do("PUT", path, body)
}

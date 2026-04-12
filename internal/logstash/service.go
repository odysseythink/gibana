// internal/logstash/service.go
package logstash

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
)

// Service proxies Logstash pipeline management via Elasticsearch _logstash API.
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
	var bodyReader *bytes.Reader
	if body != nil {
		data, _ := json.Marshal(body)
		bodyReader = bytes.NewReader(data)
	} else {
		bodyReader = bytes.NewReader(nil)
	}
	req, err := http.NewRequest(method, s.esURL+path, bodyReader)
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

// ListPipelines returns all Logstash pipelines.
func (s *Service) ListPipelines() (map[string]interface{}, error) {
	result, _, err := s.do("GET", "/_logstash/pipeline", nil)
	return result, err
}

// PutPipeline creates or updates a Logstash pipeline.
func (s *Service) PutPipeline(id string, pipeline map[string]interface{}) error {
	_, status, err := s.do("PUT", "/_logstash/pipeline/"+id, pipeline)
	if err != nil {
		return err
	}
	if status >= 400 {
		return fmt.Errorf("ES returned status %d", status)
	}
	return nil
}

// DeletePipeline deletes a Logstash pipeline.
func (s *Service) DeletePipeline(id string) error {
	_, status, err := s.do("DELETE", "/_logstash/pipeline/"+id, nil)
	if err != nil {
		return err
	}
	if status >= 400 {
		return fmt.Errorf("ES returned status %d", status)
	}
	return nil
}

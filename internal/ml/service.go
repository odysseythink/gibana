// internal/ml/service.go
package ml

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// Service proxies ML API calls to Elasticsearch.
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

// ListAnomalyDetectors returns all anomaly detection jobs.
func (s *Service) ListAnomalyDetectors() (map[string]interface{}, int, error) {
	return s.do("GET", "/_ml/anomaly_detectors", nil)
}

// CreateAnomalyDetector creates an anomaly detector job.
func (s *Service) CreateAnomalyDetector(id string, body map[string]interface{}) (map[string]interface{}, int, error) {
	return s.do("PUT", "/_ml/anomaly_detectors/"+id, body)
}

// OpenAnomalyDetector opens an anomaly detector job.
func (s *Service) OpenAnomalyDetector(id string) (map[string]interface{}, int, error) {
	return s.do("POST", "/_ml/anomaly_detectors/"+id+"/_open", nil)
}

// CloseAnomalyDetector closes an anomaly detector job.
func (s *Service) CloseAnomalyDetector(id string) (map[string]interface{}, int, error) {
	return s.do("POST", "/_ml/anomaly_detectors/"+id+"/_close", nil)
}

// ListDataFrameAnalytics returns all data frame analytics jobs.
func (s *Service) ListDataFrameAnalytics() (map[string]interface{}, int, error) {
	return s.do("GET", "/_ml/data_frame/analytics", nil)
}

// CreateDataFrameAnalytics creates a data frame analytics job.
func (s *Service) CreateDataFrameAnalytics(id string, body map[string]interface{}) (map[string]interface{}, int, error) {
	return s.do("PUT", "/_ml/data_frame/analytics/"+id, body)
}

// ListTrainedModels returns all trained models.
func (s *Service) ListTrainedModels() (map[string]interface{}, int, error) {
	return s.do("GET", "/_ml/trained_models", nil)
}

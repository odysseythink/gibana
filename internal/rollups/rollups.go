package rollups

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

// RollupJob represents a rollup job returned from ES.
type RollupJob struct {
	ID     string                 `json:"id"`
	Config map[string]interface{} `json:"config,omitempty"`
	Status map[string]interface{} `json:"status,omitempty"`
	Stats  map[string]interface{} `json:"stats,omitempty"`
}

func (s *Service) ListJobs() ([]RollupJob, error) {
	resp, err := s.do(http.MethodGet, "/_rollup/job", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var raw struct {
		Jobs []struct {
			Config map[string]interface{} `json:"config"`
			Status map[string]interface{} `json:"status"`
			Stats  map[string]interface{} `json:"stats"`
		} `json:"jobs"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, fmt.Errorf("parsing _rollup/job response: %w", err)
	}

	out := make([]RollupJob, 0, len(raw.Jobs))
	for _, j := range raw.Jobs {
		id, _ := j.Config["id"].(string)
		out = append(out, RollupJob{ID: id, Config: j.Config, Status: j.Status, Stats: j.Stats})
	}
	return out, nil
}

func (s *Service) PutJob(id string, body map[string]interface{}) error {
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_rollup/job/"+id, data)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (s *Service) DeleteJob(id string) error {
	resp, err := s.do(http.MethodDelete, "/_rollup/job/"+id, nil)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (s *Service) StartJob(id string) error {
	resp, err := s.do(http.MethodPost, "/_rollup/job/"+id+"/_start", nil)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (s *Service) StopJob(id string) error {
	resp, err := s.do(http.MethodPost, "/_rollup/job/"+id+"/_stop", nil)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

package transforms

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

// Transform represents a transform returned from ES.
type Transform struct {
	ID     string                 `json:"id"`
	Config map[string]interface{} `json:"config,omitempty"`
	Stats  map[string]interface{} `json:"stats,omitempty"`
	State  string                 `json:"state,omitempty"`
}

func (s *Service) ListTransforms() ([]Transform, error) {
	resp, err := s.do(http.MethodGet, "/_transform", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var raw struct {
		Transforms []map[string]interface{} `json:"transforms"`
		Count      int                      `json:"count"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, fmt.Errorf("parsing _transform response: %w", err)
	}

	out := make([]Transform, 0, len(raw.Transforms))
	for _, t := range raw.Transforms {
		id, _ := t["id"].(string)
		tr := Transform{ID: id, Config: t}
		out = append(out, tr)
	}
	return out, nil
}

func (s *Service) PutTransform(id string, body map[string]interface{}) error {
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_transform/"+id, data)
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

func (s *Service) DeleteTransform(id string) error {
	resp, err := s.do(http.MethodDelete, "/_transform/"+id, nil)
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

func (s *Service) StartTransform(id string) error {
	resp, err := s.do(http.MethodPost, "/_transform/"+id+"/_start", nil)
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

func (s *Service) StopTransform(id string) error {
	resp, err := s.do(http.MethodPost, "/_transform/"+id+"/_stop", nil)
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

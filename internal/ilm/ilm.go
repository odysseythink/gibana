package ilm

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

// ILMPolicy represents an ILM policy returned from ES.
type ILMPolicy struct {
	Name    string                 `json:"name"`
	Policy  map[string]interface{} `json:"policy"`
	Version int                    `json:"version,omitempty"`
}

func (s *Service) ListPolicies() ([]ILMPolicy, error) {
	resp, err := s.do(http.MethodGet, "/_ilm/policy", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var raw map[string]struct {
		Policy  map[string]interface{} `json:"policy"`
		Version int                    `json:"version"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, fmt.Errorf("parsing _ilm/policy response: %w", err)
	}

	out := make([]ILMPolicy, 0, len(raw))
	for name, v := range raw {
		out = append(out, ILMPolicy{Name: name, Policy: v.Policy, Version: v.Version})
	}
	return out, nil
}

func (s *Service) PutPolicy(name string, body map[string]interface{}) error {
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_ilm/policy/"+name, data)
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

func (s *Service) DeletePolicy(name string) error {
	resp, err := s.do(http.MethodDelete, "/_ilm/policy/"+name, nil)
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

func (s *Service) ExplainPolicy(index string) (map[string]interface{}, error) {
	resp, err := s.do(http.MethodGet, "/"+index+"/_ilm/explain", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	var result map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}
	return result, nil
}

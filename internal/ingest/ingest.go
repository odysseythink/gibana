package ingest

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

// Pipeline represents an ingest pipeline.
type Pipeline struct {
	Name        string                   `json:"name,omitempty"`
	Description string                   `json:"description,omitempty"`
	Processors  []map[string]interface{} `json:"processors,omitempty"`
	OnFailure   []map[string]interface{} `json:"on_failure,omitempty"`
}

func (s *Service) ListPipelines() ([]Pipeline, error) {
	resp, err := s.do(http.MethodGet, "/_ingest/pipeline", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var result map[string]map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("parsing _ingest/pipeline response: %w", err)
	}

	out := make([]Pipeline, 0, len(result))
	for name, body := range result {
		p := Pipeline{Name: name}
		if desc, ok := body["description"].(string); ok {
			p.Description = desc
		}
		if procs, ok := body["processors"].([]interface{}); ok {
			for _, proc := range procs {
				if m, ok := proc.(map[string]interface{}); ok {
					p.Processors = append(p.Processors, m)
				}
			}
		}
		out = append(out, p)
	}
	return out, nil
}

func (s *Service) PutPipeline(name string, pipeline *Pipeline) error {
	body := map[string]interface{}{
		"processors": pipeline.Processors,
	}
	if pipeline.Description != "" {
		body["description"] = pipeline.Description
	}
	if pipeline.OnFailure != nil {
		body["on_failure"] = pipeline.OnFailure
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_ingest/pipeline/"+name, data)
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

func (s *Service) DeletePipeline(name string) error {
	resp, err := s.do(http.MethodDelete, "/_ingest/pipeline/"+name, nil)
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

// SimulateRequest is passed to POST _ingest/pipeline/_simulate
type SimulateRequest struct {
	Pipeline *Pipeline                `json:"pipeline,omitempty"`
	Docs     []map[string]interface{} `json:"docs"`
}

func (s *Service) Simulate(req *SimulateRequest) (map[string]interface{}, error) {
	data, _ := json.Marshal(req)
	resp, err := s.do(http.MethodPost, "/_ingest/pipeline/_simulate", data)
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

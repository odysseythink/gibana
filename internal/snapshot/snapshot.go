package snapshot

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

type Repository struct {
	Name     string                 `json:"name"`
	Type     string                 `json:"type"`
	Settings map[string]interface{} `json:"settings,omitempty"`
}

func (s *Service) ListRepositories() ([]Repository, error) {
	resp, err := s.do(http.MethodGet, "/_snapshot", nil)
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
		return nil, fmt.Errorf("parsing _snapshot response: %w", err)
	}

	out := make([]Repository, 0, len(result))
	for name, body := range result {
		repo := Repository{Name: name}
		if t, ok := body["type"].(string); ok {
			repo.Type = t
		}
		if settings, ok := body["settings"].(map[string]interface{}); ok {
			repo.Settings = settings
		}
		out = append(out, repo)
	}
	return out, nil
}

func (s *Service) PutRepository(name string, repo *Repository) error {
	body := map[string]interface{}{
		"type":     repo.Type,
		"settings": repo.Settings,
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_snapshot/"+name, data)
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

func (s *Service) DeleteRepository(name string) error {
	resp, err := s.do(http.MethodDelete, "/_snapshot/"+name, nil)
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

type Snapshot struct {
	Repository string   `json:"repository,omitempty"`
	Snapshot   string   `json:"snapshot"`
	State      string   `json:"state,omitempty"`
	Indices    []string `json:"indices,omitempty"`
}

func (s *Service) ListSnapshots() ([]Snapshot, error) {
	resp, err := s.do(http.MethodGet, "/_snapshot/_all", nil)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	// Response is a list of {repository: ..., snapshots: [...]}
	var result []map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("parsing _snapshot/_all response: %w", err)
	}

	out := make([]Snapshot, 0)
	for _, entry := range result {
		repoName, _ := entry["repository"].(string)
		if snaps, ok := entry["snapshots"].([]interface{}); ok {
			for _, snapRaw := range snaps {
				if snapMap, ok := snapRaw.(map[string]interface{}); ok {
					snap := Snapshot{Repository: repoName}
					if n, ok := snapMap["snapshot"].(string); ok {
						snap.Snapshot = n
					}
					if st, ok := snapMap["state"].(string); ok {
						snap.State = st
					}
					if idxRaw, ok := snapMap["indices"].([]interface{}); ok {
						for _, i := range idxRaw {
							if idx, ok := i.(string); ok {
								snap.Indices = append(snap.Indices, idx)
							}
						}
					}
					out = append(out, snap)
				}
			}
		}
	}
	return out, nil
}

type CreateSnapshotRequest struct {
	Repository string   `json:"repository"`
	Snapshot   string   `json:"snapshot"`
	Indices    []string `json:"indices,omitempty"`
}

func (s *Service) CreateSnapshot(req *CreateSnapshotRequest) error {
	body := map[string]interface{}{}
	if req.Indices != nil {
		body["indices"] = req.Indices
	}
	data, _ := json.Marshal(body)
	path := fmt.Sprintf("/_snapshot/%s/%s", req.Repository, req.Snapshot)
	resp, err := s.do(http.MethodPut, path, data)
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

type RestoreRequest struct {
	Repository string   `json:"repository"`
	Snapshot   string   `json:"snapshot"`
	Indices    []string `json:"indices,omitempty"`
}

func (s *Service) RestoreSnapshot(req *RestoreRequest) error {
	body := map[string]interface{}{}
	if req.Indices != nil {
		body["indices"] = req.Indices
	}
	data, _ := json.Marshal(body)
	path := fmt.Sprintf("/_snapshot/%s/%s/_restore", req.Repository, req.Snapshot)
	resp, err := s.do(http.MethodPost, path, data)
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

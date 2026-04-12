package ccr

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

type FollowerIndex struct {
	Name              string `json:"name"`
	RemoteCluster     string `json:"remote_cluster"`
	LeaderIndex       string `json:"leader_index"`
	Status            string `json:"status,omitempty"`
}

func (s *Service) ListFollowerIndices() ([]FollowerIndex, error) {
	resp, err := s.do(http.MethodGet, "/_ccr/follow_info/*", nil)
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
		return nil, fmt.Errorf("parsing _ccr/follow_info response: %w", err)
	}

	out := make([]FollowerIndex, 0)
	if indices, ok := result["follower_indices"].([]interface{}); ok {
		for _, raw := range indices {
			if m, ok := raw.(map[string]interface{}); ok {
				fi := FollowerIndex{}
				if n, ok := m["follower_index"].(string); ok {
					fi.Name = n
				}
				if rc, ok := m["remote_cluster"].(string); ok {
					fi.RemoteCluster = rc
				}
				if li, ok := m["leader_index"].(string); ok {
					fi.LeaderIndex = li
				}
				if st, ok := m["status"].(string); ok {
					fi.Status = st
				}
				out = append(out, fi)
			}
		}
	}
	return out, nil
}

type CreateFollowerRequest struct {
	Name          string `json:"name"`
	RemoteCluster string `json:"remote_cluster"`
	LeaderIndex   string `json:"leader_index"`
}

func (s *Service) CreateFollowerIndex(req *CreateFollowerRequest) error {
	body := map[string]interface{}{
		"remote_cluster": req.RemoteCluster,
		"leader_index":   req.LeaderIndex,
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/"+req.Name+"/_ccr/follow", data)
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

func (s *Service) PauseFollowerIndex(name string) error {
	resp, err := s.do(http.MethodPost, "/"+name+"/_ccr/pause_follow", nil)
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

func (s *Service) ResumeFollowerIndex(name string) error {
	resp, err := s.do(http.MethodPost, "/"+name+"/_ccr/resume_follow", nil)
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

type AutoFollowPattern struct {
	Name           string   `json:"name"`
	RemoteCluster  string   `json:"remote_cluster"`
	LeaderPatterns []string `json:"leader_index_patterns"`
	FollowPrefix   string   `json:"follow_index_pattern,omitempty"`
}

func (s *Service) ListAutoFollowPatterns() ([]AutoFollowPattern, error) {
	resp, err := s.do(http.MethodGet, "/_ccr/auto_follow", nil)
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
		return nil, fmt.Errorf("parsing _ccr/auto_follow response: %w", err)
	}

	var out []AutoFollowPattern
	if patterns, ok := result["patterns"].([]interface{}); ok {
		for _, raw := range patterns {
			if m, ok := raw.(map[string]interface{}); ok {
				afp := AutoFollowPattern{}
				if n, ok := m["name"].(string); ok {
					afp.Name = n
				}
				if pattern, ok := m["pattern"].(map[string]interface{}); ok {
					if rc, ok := pattern["remote_cluster"].(string); ok {
						afp.RemoteCluster = rc
					}
					if fp, ok := pattern["follow_index_pattern"].(string); ok {
						afp.FollowPrefix = fp
					}
					if lps, ok := pattern["leader_index_patterns"].([]interface{}); ok {
						for _, lp := range lps {
							if s, ok := lp.(string); ok {
								afp.LeaderPatterns = append(afp.LeaderPatterns, s)
							}
						}
					}
				}
				out = append(out, afp)
			}
		}
	}
	return out, nil
}

func (s *Service) PutAutoFollowPattern(name string, afp *AutoFollowPattern) error {
	body := map[string]interface{}{
		"remote_cluster":        afp.RemoteCluster,
		"leader_index_patterns": afp.LeaderPatterns,
	}
	if afp.FollowPrefix != "" {
		body["follow_index_pattern"] = afp.FollowPrefix
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_ccr/auto_follow/"+name, data)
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

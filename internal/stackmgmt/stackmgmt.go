// internal/stackmgmt/stackmgmt.go
package stackmgmt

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

func (s *Service) do(method, path string, body []byte, acceptJSON bool) (*http.Response, error) {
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
	if acceptJSON {
		req.Header.Set("Accept", "application/json")
	}
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	return s.client.Do(req)
}

// ---------- Users ----------

type User struct {
	Username string   `json:"username"`
	Roles    []string `json:"roles"`
	FullName string   `json:"full_name,omitempty"`
	Email    string   `json:"email,omitempty"`
	Enabled  bool     `json:"enabled"`
}

type CreateUserRequest struct {
	Username string   `json:"username"`
	Password string   `json:"password,omitempty"`
	Roles    []string `json:"roles"`
	FullName string   `json:"full_name,omitempty"`
	Email    string   `json:"email,omitempty"`
}

func (s *Service) ListUsers() ([]User, error) {
	resp, err := s.do(http.MethodGet, "/_security/user", nil, false)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	// Elastigo returns {username: {roles, username, ...}}
	var result map[string]map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	out := make([]User, 0, len(result))
	for username, info := range result {
		u := User{Username: username, Enabled: true}
		if roles, ok := info["roles"].([]interface{}); ok {
			for _, r := range roles {
				u.Roles = append(u.Roles, fmt.Sprintf("%v", r))
			}
		}
		if v, ok := info["full_name"].(string); ok {
			u.FullName = v
		}
		if v, ok := info["email"].(string); ok {
			u.Email = v
		}
		out = append(out, u)
	}
	return out, nil
}

func (s *Service) CreateOrUpdateUser(req *CreateUserRequest) error {
	if req.Username == "" {
		return fmt.Errorf("username is required")
	}
	body := map[string]interface{}{
		"roles":     req.Roles,
		"full_name": req.FullName,
		"email":     req.Email,
	}
	if req.Password != "" {
		body["password"] = req.Password
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_security/user/"+req.Username, data, false)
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

func (s *Service) DeleteUser(username string) error {
	resp, err := s.do(http.MethodDelete, "/_security/user/"+username, nil, false)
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

// ---------- Roles (read-only, Elastigo stub) ----------

type Role struct {
	Name    string   `json:"name"`
	Cluster []string `json:"cluster,omitempty"`
	Indices []any    `json:"indices,omitempty"`
}

func (s *Service) ListRoles() ([]Role, error) {
	resp, err := s.do(http.MethodGet, "/_security/role", nil, false)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		if resp.StatusCode == http.StatusNotFound {
			return []Role{}, nil
		}
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var result map[string]map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return []Role{}, nil // Elastigo sometimes returns {} or an array; empty list is fine
	}

	out := make([]Role, 0, len(result))
	for name, info := range result {
		r := Role{Name: name}
		if c, ok := info["cluster"].([]interface{}); ok {
			for _, p := range c {
				r.Cluster = append(r.Cluster, fmt.Sprintf("%v", p))
			}
		}
		if idx, ok := info["indices"].([]interface{}); ok {
			r.Indices = idx
		}
		out = append(out, r)
	}
	return out, nil
}

// ---------- Monitoring ----------

type ClusterHealth struct {
	ClusterName         string `json:"cluster_name"`
	Status              string `json:"status"`
	NumberOfNodes       int    `json:"number_of_nodes"`
	NumberOfDataNodes   int    `json:"number_of_data_nodes"`
	ActivePrimaryShards int    `json:"active_primary_shards"`
	ActiveShards        int    `json:"active_shards"`
	UnassignedShards    int    `json:"unassigned_shards"`
}

func (s *Service) ClusterHealth() (*ClusterHealth, error) {
	resp, err := s.do(http.MethodGet, "/_cluster/health", nil, false)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	// Elastigo returns all numbers as float64 after JSON decode
	var raw map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, err
	}

	toInt := func(v interface{}) int {
		if f, ok := v.(float64); ok {
			return int(f)
		}
		return 0
	}
	toStr := func(v interface{}) string {
		if s, ok := v.(string); ok {
			return s
		}
		return ""
	}

	return &ClusterHealth{
		ClusterName:         toStr(raw["cluster_name"]),
		Status:              toStr(raw["status"]),
		NumberOfNodes:       toInt(raw["number_of_nodes"]),
		NumberOfDataNodes:   toInt(raw["number_of_data_nodes"]),
		ActivePrimaryShards: toInt(raw["active_primary_shards"]),
		ActiveShards:        toInt(raw["active_shards"]),
		UnassignedShards:    toInt(raw["unassigned_shards"]),
	}, nil
}

type Node struct {
	IP     string `json:"ip"`
	Name   string `json:"name"`
	Master string `json:"master"`
	Roles  string `json:"roles"`
}

func (s *Service) ListNodes() ([]Node, error) {
	resp, err := s.do(http.MethodGet, "/_cat/nodes", nil, true)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var rows []map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&rows); err != nil {
		return []Node{}, nil
	}

	out := make([]Node, 0, len(rows))
	for _, r := range rows {
		node := Node{}
		if v, ok := r["ip"].(string); ok {
			node.IP = v
		}
		if v, ok := r["name"].(string); ok {
			node.Name = v
		}
		if v, ok := r["master"].(string); ok {
			node.Master = v
		}
		if v, ok := r["roles"].(string); ok {
			node.Roles = v
		}
		out = append(out, node)
	}
	return out, nil
}

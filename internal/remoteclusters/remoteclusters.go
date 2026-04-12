package remoteclusters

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

type RemoteCluster struct {
	Name        string   `json:"name"`
	Seeds       []string `json:"seeds,omitempty"`
	ProxyAddress string  `json:"proxy_address,omitempty"`
	Connected   bool     `json:"connected,omitempty"`
}

func (s *Service) ListRemoteClusters() ([]RemoteCluster, error) {
	resp, err := s.do(http.MethodGet, "/_remote/info", nil)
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
		return nil, fmt.Errorf("parsing _remote/info response: %w", err)
	}

	out := make([]RemoteCluster, 0, len(result))
	for name, body := range result {
		rc := RemoteCluster{Name: name}
		if connected, ok := body["connected"].(bool); ok {
			rc.Connected = connected
		}
		if seeds, ok := body["seeds"].([]interface{}); ok {
			for _, seed := range seeds {
				if s, ok := seed.(string); ok {
					rc.Seeds = append(rc.Seeds, s)
				}
			}
		}
		if proxy, ok := body["proxy_address"].(string); ok {
			rc.ProxyAddress = proxy
		}
		out = append(out, rc)
	}
	return out, nil
}

func (s *Service) PutRemoteCluster(name string, rc *RemoteCluster) error {
	settings := map[string]interface{}{}
	if len(rc.Seeds) > 0 {
		settings["seeds"] = rc.Seeds
	}
	if rc.ProxyAddress != "" {
		settings["proxy_address"] = rc.ProxyAddress
	}
	body := map[string]interface{}{
		"persistent": map[string]interface{}{
			"cluster": map[string]interface{}{
				"remote": map[string]interface{}{
					name: settings,
				},
			},
		},
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_cluster/settings", data)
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

func (s *Service) DeleteRemoteCluster(name string) error {
	// Remove by setting null
	body := map[string]interface{}{
		"persistent": map[string]interface{}{
			"cluster": map[string]interface{}{
				"remote": map[string]interface{}{
					name: nil,
				},
			},
		},
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_cluster/settings", data)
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

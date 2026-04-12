// internal/upgrade/service.go
package upgrade

import (
	"encoding/json"
	"fmt"
	"net/http"
)

// Service queries Elasticsearch for migration deprecations.
type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

// GetStatus returns deprecation warnings from _migration/deprecations.
func (s *Service) GetStatus() (map[string]interface{}, error) {
	req, err := http.NewRequest(http.MethodGet, s.esURL+"/_migration/deprecations", nil)
	if err != nil {
		return nil, err
	}
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("elasticsearch unreachable: %w", err)
	}
	defer resp.Body.Close()
	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)
	return result, nil
}

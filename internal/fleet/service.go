// internal/fleet/service.go
package fleet

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/odysseythink/gibana/internal/savedobj"
)

// Service handles Fleet agents, policies, and enrollment keys.
type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
	store  *savedobj.Store
}

func NewService(esURL string, client *http.Client, esUser, esPass string, store *savedobj.Store) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass, store: store}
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

// ListAgents queries the .fleet-agents index.
func (s *Service) ListAgents() ([]Agent, error) {
	query := map[string]interface{}{
		"size": 100,
		"query": map[string]interface{}{
			"match_all": map[string]interface{}{},
		},
	}
	result, _, err := s.do("POST", "/.fleet-agents/_search", query)
	if err != nil {
		return []Agent{}, nil // return empty if index doesn't exist
	}

	hits, _ := result["hits"].(map[string]interface{})
	if hits == nil {
		return []Agent{}, nil
	}
	hitsArr, _ := hits["hits"].([]interface{})
	agents := make([]Agent, 0, len(hitsArr))
	for _, h := range hitsArr {
		hit, ok := h.(map[string]interface{})
		if !ok {
			continue
		}
		src, _ := hit["_source"].(map[string]interface{})
		if src == nil {
			continue
		}
		agent := Agent{
			ID:          getString(hit, "_id"),
			Status:      getString(src, "status"),
			PolicyID:    getString(src, "policy_id"),
			LastCheckin: getString(src, "last_checkin"),
			EnrolledAt:  getString(src, "enrolled_at"),
		}
		if meta, ok := src["local_metadata"].(map[string]interface{}); ok {
			agent.LocalMetadata = meta
			// Try to extract version from nested metadata
			if agentMeta, ok := meta["elastic"].(map[string]interface{}); ok {
				if agentInfo, ok := agentMeta["agent"].(map[string]interface{}); ok {
					agent.Version, _ = agentInfo["version"].(string)
				}
			}
		}
		agents = append(agents, agent)
	}
	return agents, nil
}

// ListAgentPolicies lists agent policies from saved objects.
func (s *Service) ListAgentPolicies() ([]AgentPolicy, error) {
	resp, err := s.store.Find("default", savedobj.FindOptions{
		Type:    "fleet-agent-policy",
		PerPage: 100,
		Page:    1,
	})
	if err != nil {
		return []AgentPolicy{}, nil
	}
	policies := make([]AgentPolicy, 0, len(resp.SavedObjects))
	for _, obj := range resp.SavedObjects {
		p := AgentPolicy{
			ID:        obj.ID,
			UpdatedAt: obj.UpdatedAt.Format(time.RFC3339),
		}
		if name, ok := obj.Attributes["name"].(string); ok {
			p.Name = name
		}
		if ns, ok := obj.Attributes["namespace"].(string); ok {
			p.Namespace = ns
		}
		if desc, ok := obj.Attributes["description"].(string); ok {
			p.Description = desc
		}
		if isDefault, ok := obj.Attributes["is_default"].(bool); ok {
			p.IsDefault = isDefault
		}
		policies = append(policies, p)
	}
	return policies, nil
}

// CreateAgentPolicy creates an agent policy as a saved object.
func (s *Service) CreateAgentPolicy(policy AgentPolicy) (*AgentPolicy, error) {
	if policy.ID == "" {
		policy.ID = uuid.New().String()
	}
	obj := &savedobj.SavedObject{
		ID:   policy.ID,
		Type: "fleet-agent-policy",
		Attributes: map[string]interface{}{
			"name":        policy.Name,
			"namespace":   policy.Namespace,
			"description": policy.Description,
			"is_default":  policy.IsDefault,
		},
	}
	created, err := s.store.Create("default", obj)
	if err != nil {
		return nil, err
	}
	policy.ID = created.ID
	policy.UpdatedAt = created.UpdatedAt.Format(time.RFC3339)
	return &policy, nil
}

// ListEnrollmentKeys lists enrollment API keys from saved objects.
func (s *Service) ListEnrollmentKeys() ([]EnrollmentAPIKey, error) {
	resp, err := s.store.Find("default", savedobj.FindOptions{
		Type:    "fleet-enrollment-api-key",
		PerPage: 100,
		Page:    1,
	})
	if err != nil {
		return []EnrollmentAPIKey{}, nil
	}
	keys := make([]EnrollmentAPIKey, 0, len(resp.SavedObjects))
	for _, obj := range resp.SavedObjects {
		k := EnrollmentAPIKey{
			ID:        obj.ID,
			CreatedAt: obj.UpdatedAt.Format(time.RFC3339),
		}
		if name, ok := obj.Attributes["name"].(string); ok {
			k.Name = name
		}
		if active, ok := obj.Attributes["active"].(bool); ok {
			k.Active = active
		} else {
			k.Active = true
		}
		if policyID, ok := obj.Attributes["policy_id"].(string); ok {
			k.PolicyID = policyID
		}
		if apiKey, ok := obj.Attributes["api_key"].(string); ok {
			k.APIKey = apiKey
		}
		keys = append(keys, k)
	}
	return keys, nil
}

// CreateEnrollmentKey creates a new enrollment API key as a saved object.
func (s *Service) CreateEnrollmentKey(key EnrollmentAPIKey) (*EnrollmentAPIKey, error) {
	if key.ID == "" {
		key.ID = uuid.New().String()
	}
	// Generate a placeholder API key
	apiKey := fmt.Sprintf("%s:%s", key.ID[:8], uuid.New().String()[:12])

	obj := &savedobj.SavedObject{
		ID:   key.ID,
		Type: "fleet-enrollment-api-key",
		Attributes: map[string]interface{}{
			"name":       key.Name,
			"active":     true,
			"policy_id":  key.PolicyID,
			"api_key":    apiKey,
			"created_at": time.Now().UTC().Format(time.RFC3339),
		},
	}
	created, err := s.store.Create("default", obj)
	if err != nil {
		return nil, err
	}
	key.ID = created.ID
	key.Active = true
	key.APIKey = apiKey
	key.CreatedAt = created.UpdatedAt.Format(time.RFC3339)
	return &key, nil
}

func getString(m map[string]interface{}, key string) string {
	v, _ := m[key].(string)
	return v
}

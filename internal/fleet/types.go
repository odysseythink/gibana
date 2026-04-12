// internal/fleet/types.go
package fleet

// Agent represents a Fleet agent.
type Agent struct {
	ID             string `json:"id"`
	Status         string `json:"status"`
	LocalMetadata  map[string]interface{} `json:"local_metadata,omitempty"`
	PolicyID       string `json:"policy_id,omitempty"`
	Version        string `json:"version,omitempty"`
	LastCheckin    string `json:"last_checkin,omitempty"`
	EnrolledAt     string `json:"enrolled_at,omitempty"`
}

// AgentPolicy represents a Fleet agent policy (stored as saved object).
type AgentPolicy struct {
	ID             string `json:"id"`
	Name           string `json:"name"`
	Namespace      string `json:"namespace,omitempty"`
	Description    string `json:"description,omitempty"`
	MonitoringEnabled []string `json:"monitoring_enabled,omitempty"`
	IsDefault      bool   `json:"is_default,omitempty"`
	AgentCount     int    `json:"agent_count,omitempty"`
	UpdatedAt      string `json:"updated_at,omitempty"`
}

// EnrollmentAPIKey represents a Fleet enrollment token.
type EnrollmentAPIKey struct {
	ID         string `json:"id"`
	Name       string `json:"name,omitempty"`
	Active     bool   `json:"active"`
	APIKey     string `json:"api_key,omitempty"`
	APIKeyID   string `json:"api_key_id,omitempty"`
	PolicyID   string `json:"policy_id,omitempty"`
	CreatedAt  string `json:"created_at,omitempty"`
}

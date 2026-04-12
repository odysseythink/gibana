// internal/actions/types.go
package actions

// ActionType defines a connector type that can be registered with the registry.
type ActionType struct {
	ID   string
	Name string
	// Execute runs the connector action with the given config, secrets, and params.
	// Returns a result map or an error.
	Execute func(config, secrets, params map[string]interface{}) (map[string]interface{}, error)
}

// ActionInstance is a configured connector stored as a saved object of type "action".
type ActionInstance struct {
	ID         string                 `json:"id"`
	Name       string                 `json:"name"`
	ActionTypeID string               `json:"actionTypeId"`
	Config     map[string]interface{} `json:"config"`
	// Secrets are stored but never returned to the client.
	IsMissingSecrets bool             `json:"isMissingSecrets"`
}

// ExecuteResult wraps the outcome of a connector execution.
type ExecuteResult struct {
	ActionID  string                 `json:"actionId"`
	Status    string                 `json:"status"` // "ok" or "error"
	Data      map[string]interface{} `json:"data,omitempty"`
	Message   string                 `json:"message,omitempty"`
}

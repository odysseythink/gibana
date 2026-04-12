// internal/inference/types.go
package inference

// InferenceEndpoint represents an inference API endpoint.
type InferenceEndpoint struct {
	InferenceID string                 `json:"inference_id"`
	TaskType    string                 `json:"task_type,omitempty"`
	ServiceType string                 `json:"service,omitempty"`
	ServiceSettings map[string]interface{} `json:"service_settings,omitempty"`
}

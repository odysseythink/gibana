// internal/ml/types.go
package ml

// AnomalyDetector represents an ML anomaly detection job.
type AnomalyDetector struct {
	JobID          string `json:"job_id"`
	Description    string `json:"description,omitempty"`
	State          string `json:"state,omitempty"`
	DataDescription struct {
		TimeField  string `json:"time_field"`
		TimeFormat string `json:"time_format,omitempty"`
	} `json:"data_description,omitempty"`
	AnalysisConfig map[string]interface{} `json:"analysis_config,omitempty"`
	CreateTime     int64                  `json:"create_time,omitempty"`
}

// DataFrameAnalyticsJob represents an ML data frame analytics job.
type DataFrameAnalyticsJob struct {
	ID             string                 `json:"id"`
	Description    string                 `json:"description,omitempty"`
	State          string                 `json:"state,omitempty"`
	Analysis       map[string]interface{} `json:"analysis,omitempty"`
	Source         map[string]interface{} `json:"source,omitempty"`
	Dest           map[string]interface{} `json:"dest,omitempty"`
	CreateTime     int64                  `json:"create_time,omitempty"`
}

// TrainedModel represents a trained ML model.
type TrainedModel struct {
	ModelID          string                 `json:"model_id"`
	ModelType        string                 `json:"model_type,omitempty"`
	Description      string                 `json:"description,omitempty"`
	CreateTime       int64                  `json:"create_time,omitempty"`
	TrainingDataSize int64                  `json:"training_data_size,omitempty"`
	Metadata         map[string]interface{} `json:"metadata,omitempty"`
}

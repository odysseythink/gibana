// internal/sampledata/types.go
package sampledata

// Dataset represents a sample dataset available for installation.
type Dataset struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	IndexName   string `json:"indexName"`
	DocCount    int    `json:"docCount"`
}

var availableDatasets = []Dataset{
	{
		ID:          "ecommerce",
		Name:        "Sample eCommerce orders",
		Description: "Sample data, visualizations, and dashboards for tracking eCommerce orders.",
		IndexName:   "kibana_sample_data_ecommerce",
		DocCount:    4675,
	},
	{
		ID:          "flights",
		Name:        "Sample flight data",
		Description: "Sample data, visualizations, and dashboards for monitoring flight routes.",
		IndexName:   "kibana_sample_data_flights",
		DocCount:    13059,
	},
	{
		ID:          "logs",
		Name:        "Sample web logs",
		Description: "Sample data, visualizations, and dashboards for monitoring web server logs.",
		IndexName:   "kibana_sample_data_logs",
		DocCount:    14074,
	},
}

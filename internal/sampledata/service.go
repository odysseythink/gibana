// internal/sampledata/service.go
package sampledata

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"time"
)

// Service manages sample data operations.
type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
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

// ListDatasets returns available sample datasets with install status.
func (s *Service) ListDatasets() ([]map[string]interface{}, error) {
	result := make([]map[string]interface{}, 0, len(availableDatasets))
	for _, ds := range availableDatasets {
		// Check if index exists
		_, status, _ := s.do("HEAD", "/"+ds.IndexName, nil)
		installed := status == 200

		entry := map[string]interface{}{
			"id":          ds.ID,
			"name":        ds.Name,
			"description": ds.Description,
			"indexName":   ds.IndexName,
			"docCount":    ds.DocCount,
			"installed":   installed,
		}
		result = append(result, entry)
	}
	return result, nil
}

// InstallDataset bulk-indexes a sample dataset.
func (s *Service) InstallDataset(name string) error {
	var ds *Dataset
	for i, d := range availableDatasets {
		if d.ID == name {
			ds = &availableDatasets[i]
			break
		}
	}
	if ds == nil {
		return fmt.Errorf("unknown dataset: %s", name)
	}

	// Create the index
	s.do("PUT", "/"+ds.IndexName, map[string]interface{}{
		"settings": map[string]interface{}{"number_of_shards": 1, "number_of_replicas": 0},
	})

	// Generate and bulk-index sample docs
	docs := generateSampleDocs(ds.ID, 50) // generate 50 sample docs
	var bulkBody bytes.Buffer
	for _, doc := range docs {
		meta := map[string]interface{}{"index": map[string]interface{}{"_index": ds.IndexName}}
		metaBytes, _ := json.Marshal(meta)
		docBytes, _ := json.Marshal(doc)
		bulkBody.Write(metaBytes)
		bulkBody.WriteByte('\n')
		bulkBody.Write(docBytes)
		bulkBody.WriteByte('\n')
	}

	req, err := http.NewRequest("POST", s.esURL+"/_bulk?refresh=wait_for", &bulkBody)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-ndjson")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("bulk index failed: %w", err)
	}
	resp.Body.Close()
	return nil
}

// RemoveDataset deletes the sample data index.
func (s *Service) RemoveDataset(name string) error {
	var ds *Dataset
	for i, d := range availableDatasets {
		if d.ID == name {
			ds = &availableDatasets[i]
			break
		}
	}
	if ds == nil {
		return fmt.Errorf("unknown dataset: %s", name)
	}
	_, status, err := s.do("DELETE", "/"+ds.IndexName, nil)
	if err != nil {
		return err
	}
	if status >= 400 && status != 404 {
		return fmt.Errorf("delete failed with status %d", status)
	}
	return nil
}

func generateSampleDocs(datasetID string, count int) []map[string]interface{} {
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))
	docs := make([]map[string]interface{}, 0, count)
	now := time.Now()

	switch datasetID {
	case "ecommerce":
		categories := []string{"Men's Clothing", "Women's Clothing", "Electronics", "Home & Garden"}
		for i := 0; i < count; i++ {
			ts := now.Add(-time.Duration(rng.Intn(30*24)) * time.Hour)
			docs = append(docs, map[string]interface{}{
				"@timestamp":    ts.UTC().Format(time.RFC3339),
				"order_id":      fmt.Sprintf("ORD-%06d", rng.Intn(999999)),
				"customer_id":   fmt.Sprintf("CUST-%04d", rng.Intn(9999)),
				"total_price":   float64(rng.Intn(50000)) / 100.0,
				"currency":      "USD",
				"category":      categories[rng.Intn(len(categories))],
				"items_count":   rng.Intn(5) + 1,
			})
		}
	case "flights":
		origins := []string{"JFK", "LAX", "ORD", "ATL", "LHR", "CDG", "NRT"}
		carriers := []string{"Kibana Airlines", "ES-Air", "Logstash Airways", "Beats Airlines"}
		for i := 0; i < count; i++ {
			ts := now.Add(-time.Duration(rng.Intn(30*24)) * time.Hour)
			docs = append(docs, map[string]interface{}{
				"@timestamp":       ts.UTC().Format(time.RFC3339),
				"FlightNum":        fmt.Sprintf("KA%04d", rng.Intn(9999)),
				"Origin":           origins[rng.Intn(len(origins))],
				"Dest":             origins[rng.Intn(len(origins))],
				"Carrier":          carriers[rng.Intn(len(carriers))],
				"FlightTimeMin":    float64(rng.Intn(600) + 30),
				"AvgTicketPrice":   float64(rng.Intn(100000)) / 100.0,
				"Cancelled":        rng.Intn(10) < 1,
				"FlightDelayMin":   rng.Intn(120),
			})
		}
	case "logs":
		paths := []string{"/index.html", "/api/v1/users", "/static/main.js", "/favicon.ico"}
		methods := []string{"GET", "POST", "PUT", "DELETE"}
		for i := 0; i < count; i++ {
			ts := now.Add(-time.Duration(rng.Intn(7*24)) * time.Hour)
			status := []int{200, 200, 200, 301, 404, 500}[rng.Intn(6)]
			docs = append(docs, map[string]interface{}{
				"@timestamp":  ts.UTC().Format(time.RFC3339),
				"request":     fmt.Sprintf("%s %s HTTP/1.1", methods[rng.Intn(len(methods))], paths[rng.Intn(len(paths))]),
				"response":    status,
				"bytes":       rng.Intn(50000),
				"ip":          fmt.Sprintf("%d.%d.%d.%d", rng.Intn(256), rng.Intn(256), rng.Intn(256), rng.Intn(256)),
				"agent":       "Mozilla/5.0",
			})
		}
	}
	return docs
}

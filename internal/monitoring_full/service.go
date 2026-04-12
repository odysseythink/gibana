// internal/monitoring_full/service.go
package monitoring_full

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
)

// Service queries Elasticsearch cluster/node/kibana/logstash stats.
type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

func (s *Service) do(method, path string, body interface{}) (map[string]interface{}, error) {
	var bodyReader *bytes.Reader
	if body != nil {
		data, _ := json.Marshal(body)
		bodyReader = bytes.NewReader(data)
	} else {
		bodyReader = bytes.NewReader(nil)
	}
	req, err := http.NewRequest(method, s.esURL+path, bodyReader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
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

// ListClusters returns cluster info.
func (s *Service) ListClusters() ([]map[string]interface{}, error) {
	result, err := s.do("GET", "/_nodes/stats?filter_path=cluster_name,nodes.*.name", nil)
	if err != nil {
		return nil, err
	}
	clusterName, _ := result["cluster_name"].(string)
	cluster := map[string]interface{}{
		"id":     clusterName,
		"name":   clusterName,
		"status": "green",
	}
	health, _ := s.do("GET", "/_cluster/health", nil)
	if health != nil {
		if st, ok := health["status"].(string); ok {
			cluster["status"] = st
		}
	}
	if nodes, ok := result["nodes"].(map[string]interface{}); ok {
		cluster["node_count"] = len(nodes)
	}
	return []map[string]interface{}{cluster}, nil
}

// ListESNodes returns node stats for all ES nodes.
func (s *Service) ListESNodes() ([]map[string]interface{}, error) {
	result, err := s.do("GET", "/_nodes/stats/os,jvm,fs", nil)
	if err != nil {
		return nil, err
	}
	nodes, _ := result["nodes"].(map[string]interface{})
	list := make([]map[string]interface{}, 0, len(nodes))
	for id, v := range nodes {
		node, _ := v.(map[string]interface{})
		if node == nil {
			continue
		}
		entry := map[string]interface{}{"id": id}
		if name, ok := node["name"].(string); ok {
			entry["name"] = name
		}
		if os, ok := node["os"].(map[string]interface{}); ok {
			if cpu, ok := os["cpu"].(map[string]interface{}); ok {
				entry["cpu_percent"] = cpu["percent"]
			}
		}
		if jvm, ok := node["jvm"].(map[string]interface{}); ok {
			if mem, ok := jvm["mem"].(map[string]interface{}); ok {
				entry["heap_used_percent"] = mem["heap_used_percent"]
			}
		}
		if fs, ok := node["fs"].(map[string]interface{}); ok {
			if total, ok := fs["total"].(map[string]interface{}); ok {
				entry["disk_available_bytes"] = total["available_in_bytes"]
				entry["disk_total_bytes"] = total["total_in_bytes"]
			}
		}
		list = append(list, entry)
	}
	return list, nil
}

// ListKibanaInstances returns a placeholder Kibana instance list.
func (s *Service) ListKibanaInstances() ([]map[string]interface{}, error) {
	return []map[string]interface{}{
		{
			"id":      "kibana-1",
			"name":    "kibana-1",
			"status":  "green",
			"version": "9.3.3",
		},
	}, nil
}

// ListLogstashNodes queries logstash pipeline info.
func (s *Service) ListLogstashNodes() ([]map[string]interface{}, error) {
	result, err := s.do("GET", "/_logstash/pipeline", nil)
	if err != nil {
		return []map[string]interface{}{}, nil
	}
	pipelines, _ := result["pipelines"].(map[string]interface{})
	list := make([]map[string]interface{}, 0, len(pipelines))
	for id, v := range pipelines {
		p, _ := v.(map[string]interface{})
		entry := map[string]interface{}{"id": id}
		if p != nil {
			entry["pipeline"] = p
		}
		list = append(list, entry)
	}
	return list, nil
}

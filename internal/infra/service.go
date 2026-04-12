// internal/infra/service.go
package infra

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// Service queries metricbeat-* Elasticsearch indices for infrastructure metrics.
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
	var reqBody io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reqBody = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, s.esURL+path, reqBody)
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

// ListHosts returns distinct hosts with current CPU/memory metrics.
func (s *Service) ListHosts() ([]Host, error) {
	query := map[string]interface{}{
		"size": 0,
		"aggs": map[string]interface{}{
			"hosts": map[string]interface{}{
				"terms": map[string]interface{}{
					"field": "host.name",
					"size":  200,
				},
				"aggs": map[string]interface{}{
					"avg_cpu": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.cpu.total.pct"},
					},
					"avg_mem": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.memory.actual.used.pct"},
					},
					"avg_disk": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.filesystem.used.pct"},
					},
					"latest": map[string]interface{}{
						"top_hits": map[string]interface{}{
							"size": 1,
							"_source": []string{"host.ip", "host.os.name", "@timestamp"},
							"sort": []interface{}{
								map[string]interface{}{"@timestamp": "desc"},
							},
						},
					},
				},
			},
		},
	}

	result, err := s.do("POST", "/metricbeat-*/_search", query)
	if err != nil {
		return nil, err
	}

	aggs, _ := result["aggregations"].(map[string]interface{})
	if aggs == nil {
		return []Host{}, nil
	}
	hostsAgg, _ := aggs["hosts"].(map[string]interface{})
	if hostsAgg == nil {
		return []Host{}, nil
	}
	buckets, _ := hostsAgg["buckets"].([]interface{})
	hosts := make([]Host, 0, len(buckets))
	for _, b := range buckets {
		bucket, ok := b.(map[string]interface{})
		if !ok {
			continue
		}
		name, _ := bucket["key"].(string)
		host := Host{ID: name, Name: name}
		if avg, ok := bucket["avg_cpu"].(map[string]interface{}); ok {
			if v, ok := avg["value"].(float64); ok {
				host.CPUPct = v * 100.0
			}
		}
		if avg, ok := bucket["avg_mem"].(map[string]interface{}); ok {
			if v, ok := avg["value"].(float64); ok {
				host.MemPct = v * 100.0
			}
		}
		if avg, ok := bucket["avg_disk"].(map[string]interface{}); ok {
			if v, ok := avg["value"].(float64); ok {
				host.DiskPct = v * 100.0
			}
		}
		if latest, ok := bucket["latest"].(map[string]interface{}); ok {
			if hits, ok := latest["hits"].(map[string]interface{}); ok {
				if hitsArr, ok := hits["hits"].([]interface{}); ok && len(hitsArr) > 0 {
					if hit, ok := hitsArr[0].(map[string]interface{}); ok {
						src, _ := hit["_source"].(map[string]interface{})
						if src != nil {
							host.LastSeen, _ = src["@timestamp"].(string)
							if hostObj, ok := src["host"].(map[string]interface{}); ok {
								if ip, ok := hostObj["ip"].(string); ok {
									host.IP = ip
								}
								if osObj, ok := hostObj["os"].(map[string]interface{}); ok {
									host.OS, _ = osObj["name"].(string)
								}
							}
						}
					}
				}
			}
		}
		hosts = append(hosts, host)
	}
	return hosts, nil
}

// GetHostMetrics returns time-series metric points for a specific host.
func (s *Service) GetHostMetrics(hostID string) (*HostMetrics, error) {
	query := map[string]interface{}{
		"size": 0,
		"query": map[string]interface{}{
			"term": map[string]interface{}{"host.name": hostID},
		},
		"aggs": map[string]interface{}{
			"over_time": map[string]interface{}{
				"date_histogram": map[string]interface{}{
					"field":             "@timestamp",
					"calendar_interval": "1m",
				},
				"aggs": map[string]interface{}{
					"cpu": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.cpu.total.pct"},
					},
					"mem": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.memory.actual.used.pct"},
					},
					"disk": map[string]interface{}{
						"avg": map[string]interface{}{"field": "system.filesystem.used.pct"},
					},
				},
			},
		},
	}

	result, err := s.do("POST", "/metricbeat-*/_search", query)
	if err != nil {
		return nil, err
	}

	metrics := &HostMetrics{HostID: hostID}
	aggs, _ := result["aggregations"].(map[string]interface{})
	if aggs == nil {
		return metrics, nil
	}
	overTime, _ := aggs["over_time"].(map[string]interface{})
	if overTime == nil {
		return metrics, nil
	}
	buckets, _ := overTime["buckets"].([]interface{})
	for _, b := range buckets {
		bucket, ok := b.(map[string]interface{})
		if !ok {
			continue
		}
		ts, _ := bucket["key_as_string"].(string)
		if cpu, ok := bucket["cpu"].(map[string]interface{}); ok {
			if v, ok := cpu["value"].(float64); ok {
				metrics.CPU = append(metrics.CPU, MetricPoint{Timestamp: ts, Value: v * 100.0})
			}
		}
		if mem, ok := bucket["mem"].(map[string]interface{}); ok {
			if v, ok := mem["value"].(float64); ok {
				metrics.Memory = append(metrics.Memory, MetricPoint{Timestamp: ts, Value: v * 100.0})
			}
		}
		if disk, ok := bucket["disk"].(map[string]interface{}); ok {
			if v, ok := disk["value"].(float64); ok {
				metrics.Disk = append(metrics.Disk, MetricPoint{Timestamp: ts, Value: v * 100.0})
			}
		}
	}
	return metrics, nil
}

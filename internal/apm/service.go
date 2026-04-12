// internal/apm/service.go
package apm

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// Service queries apm-* Elasticsearch indices for APM data.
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

// ListServices returns distinct services from apm-* indices.
func (s *Service) ListServices() ([]APMService, error) {
	query := map[string]interface{}{
		"size": 0,
		"aggs": map[string]interface{}{
			"services": map[string]interface{}{
				"terms": map[string]interface{}{
					"field": "service.name",
					"size":  100,
				},
				"aggs": map[string]interface{}{
					"avg_duration": map[string]interface{}{
						"avg": map[string]interface{}{"field": "transaction.duration.us"},
					},
					"language": map[string]interface{}{
						"terms": map[string]interface{}{
							"field": "service.language.name",
							"size":  1,
						},
					},
				},
			},
		},
	}

	result, err := s.do("POST", "/apm-*/_search", query)
	if err != nil {
		return nil, err
	}

	aggs, _ := result["aggregations"].(map[string]interface{})
	if aggs == nil {
		return []APMService{}, nil
	}
	servicesAgg, _ := aggs["services"].(map[string]interface{})
	if servicesAgg == nil {
		return []APMService{}, nil
	}
	buckets, _ := servicesAgg["buckets"].([]interface{})
	services := make([]APMService, 0, len(buckets))
	for _, b := range buckets {
		bucket, ok := b.(map[string]interface{})
		if !ok {
			continue
		}
		svc := APMService{Name: bucket["key"].(string)}
		if avgDur, ok := bucket["avg_duration"].(map[string]interface{}); ok {
			if v, ok := avgDur["value"].(float64); ok {
				svc.AvgLatency = v / 1000.0 // convert us to ms
			}
		}
		if langAgg, ok := bucket["language"].(map[string]interface{}); ok {
			if langBuckets, ok := langAgg["buckets"].([]interface{}); ok && len(langBuckets) > 0 {
				if lb, ok := langBuckets[0].(map[string]interface{}); ok {
					svc.Language, _ = lb["key"].(string)
				}
			}
		}
		services = append(services, svc)
	}
	return services, nil
}

// ListTransactions returns transactions for a named service.
func (s *Service) ListTransactions(serviceName string) ([]Transaction, error) {
	query := map[string]interface{}{
		"size": 50,
		"query": map[string]interface{}{
			"bool": map[string]interface{}{
				"filter": []interface{}{
					map[string]interface{}{"term": map[string]interface{}{"service.name": serviceName}},
					map[string]interface{}{"term": map[string]interface{}{"processor.event": "transaction"}},
				},
			},
		},
		"sort": []interface{}{
			map[string]interface{}{"@timestamp": map[string]interface{}{"order": "desc"}},
		},
	}

	result, err := s.do("POST", "/apm-*/_search", query)
	if err != nil {
		return nil, err
	}
	return parseTransactions(result), nil
}

// ListErrors returns error events for a named service.
func (s *Service) ListErrors(serviceName string) ([]ErrorEvent, error) {
	query := map[string]interface{}{
		"size": 50,
		"query": map[string]interface{}{
			"bool": map[string]interface{}{
				"filter": []interface{}{
					map[string]interface{}{"term": map[string]interface{}{"service.name": serviceName}},
					map[string]interface{}{"term": map[string]interface{}{"processor.event": "error"}},
				},
			},
		},
		"sort": []interface{}{
			map[string]interface{}{"@timestamp": map[string]interface{}{"order": "desc"}},
		},
	}

	result, err := s.do("POST", "/apm-*/_search", query)
	if err != nil {
		return nil, err
	}
	return parseErrors(result), nil
}

// GetTrace returns spans for a specific trace ID.
func (s *Service) GetTrace(traceID string) (*Trace, error) {
	query := map[string]interface{}{
		"size": 500,
		"query": map[string]interface{}{
			"term": map[string]interface{}{"trace.id": traceID},
		},
		"sort": []interface{}{
			map[string]interface{}{"@timestamp": map[string]interface{}{"order": "asc"}},
		},
	}

	result, err := s.do("POST", "/apm-*/_search", query)
	if err != nil {
		return nil, err
	}
	spans := parseSpans(result)
	return &Trace{ID: traceID, Spans: spans}, nil
}

func parseTransactions(result map[string]interface{}) []Transaction {
	hits := getHits(result)
	txns := make([]Transaction, 0, len(hits))
	for _, h := range hits {
		hit, ok := h.(map[string]interface{})
		if !ok {
			continue
		}
		src, _ := hit["_source"].(map[string]interface{})
		if src == nil {
			continue
		}
		txn := Transaction{ID: getString(hit, "_id")}
		if trace, ok := src["trace"].(map[string]interface{}); ok {
			txn.TraceID, _ = trace["id"].(string)
		}
		if t, ok := src["transaction"].(map[string]interface{}); ok {
			txn.Name, _ = t["name"].(string)
			txn.Type, _ = t["type"].(string)
			txn.Result, _ = t["result"].(string)
			if dur, ok := t["duration"].(map[string]interface{}); ok {
				if us, ok := dur["us"].(float64); ok {
					txn.DurationMs = us / 1000.0
				}
			}
		}
		txn.Timestamp, _ = src["@timestamp"].(string)
		txns = append(txns, txn)
	}
	return txns
}

func parseErrors(result map[string]interface{}) []ErrorEvent {
	hits := getHits(result)
	errs := make([]ErrorEvent, 0, len(hits))
	for _, h := range hits {
		hit, ok := h.(map[string]interface{})
		if !ok {
			continue
		}
		src, _ := hit["_source"].(map[string]interface{})
		if src == nil {
			continue
		}
		ev := ErrorEvent{ID: getString(hit, "_id")}
		if trace, ok := src["trace"].(map[string]interface{}); ok {
			ev.TraceID, _ = trace["id"].(string)
		}
		if e, ok := src["error"].(map[string]interface{}); ok {
			ev.Culprit, _ = e["culprit"].(string)
			if exc, ok := e["exception"].([]interface{}); ok && len(exc) > 0 {
				if ex, ok := exc[0].(map[string]interface{}); ok {
					ev.Message, _ = ex["message"].(string)
					ev.Type, _ = ex["type"].(string)
				}
			}
			if log, ok := e["log"].(map[string]interface{}); ok && ev.Message == "" {
				ev.Message, _ = log["message"].(string)
			}
		}
		ev.Timestamp, _ = src["@timestamp"].(string)
		errs = append(errs, ev)
	}
	return errs
}

func parseSpans(result map[string]interface{}) []Span {
	hits := getHits(result)
	spans := make([]Span, 0, len(hits))
	for _, h := range hits {
		hit, ok := h.(map[string]interface{})
		if !ok {
			continue
		}
		src, _ := hit["_source"].(map[string]interface{})
		if src == nil {
			continue
		}
		sp := Span{ID: getString(hit, "_id")}
		if trace, ok := src["trace"].(map[string]interface{}); ok {
			sp.TraceID, _ = trace["id"].(string)
		}
		if parent, ok := src["parent"].(map[string]interface{}); ok {
			sp.ParentID, _ = parent["id"].(string)
		}
		if svc, ok := src["service"].(map[string]interface{}); ok {
			sp.ServiceName, _ = svc["name"].(string)
		}

		event, _ := src["processor"].(map[string]interface{})
		eventType := ""
		if event != nil {
			eventType, _ = event["event"].(string)
		}

		if eventType == "span" {
			if s, ok := src["span"].(map[string]interface{}); ok {
				sp.Name, _ = s["name"].(string)
				sp.Type, _ = s["type"].(string)
				sp.Subtype, _ = s["subtype"].(string)
				if dur, ok := s["duration"].(map[string]interface{}); ok {
					if us, ok := dur["us"].(float64); ok {
						sp.DurationMs = us / 1000.0
					}
				}
				if start, ok := s["start"].(map[string]interface{}); ok {
					if us, ok := start["us"].(float64); ok {
						sp.StartMs = us / 1000.0
					}
				}
			}
		} else {
			// transaction acting as root span
			if t, ok := src["transaction"].(map[string]interface{}); ok {
				sp.Name, _ = t["name"].(string)
				sp.Type, _ = t["type"].(string)
				sp.ID, _ = t["id"].(string)
				if dur, ok := t["duration"].(map[string]interface{}); ok {
					if us, ok := dur["us"].(float64); ok {
						sp.DurationMs = us / 1000.0
					}
				}
			}
		}
		spans = append(spans, sp)
	}
	return spans
}

func getHits(result map[string]interface{}) []interface{} {
	hits, _ := result["hits"].(map[string]interface{})
	if hits == nil {
		return nil
	}
	hitsArr, _ := hits["hits"].([]interface{})
	return hitsArr
}

func getString(m map[string]interface{}, key string) string {
	v, _ := m[key].(string)
	return v
}

// internal/security_solution/signals.go
package security_solution

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

const signalsIndex = ".siem-signals-default"

// SignalsService queries and manages signals from the .siem-signals-* index.
type SignalsService struct {
	esURL    string
	client   *http.Client
	esUser   string
	esPass   string
}

func NewSignalsService(esURL string, client *http.Client, esUser, esPass string) *SignalsService {
	return &SignalsService{
		esURL:  esURL,
		client: client,
		esUser: esUser,
		esPass: esPass,
	}
}

func (s *SignalsService) do(req *http.Request) (*http.Response, error) {
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	return s.client.Do(req)
}

// ListSignals returns signals filtered by status and time range.
func (s *SignalsService) ListSignals(status SignalStatus, from, to string, page, perPage int) ([]Signal, int, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 20
	}

	filters := []map[string]interface{}{}
	if status != "" {
		filters = append(filters, map[string]interface{}{
			"term": map[string]interface{}{"signal.status": string(status)},
		})
	}
	if from != "" || to != "" {
		rangeFilter := map[string]interface{}{}
		if from != "" {
			rangeFilter["gte"] = from
		}
		if to != "" {
			rangeFilter["lte"] = to
		}
		filters = append(filters, map[string]interface{}{
			"range": map[string]interface{}{"@timestamp": rangeFilter},
		})
	}

	query := map[string]interface{}{"match_all": map[string]interface{}{}}
	if len(filters) > 0 {
		query = map[string]interface{}{
			"bool": map[string]interface{}{"filter": filters},
		}
	}

	body := map[string]interface{}{
		"query": query,
		"sort":  []map[string]interface{}{{"@timestamp": map[string]interface{}{"order": "desc"}}},
		"from":  (page - 1) * perPage,
		"size":  perPage,
	}

	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_search", s.esURL, signalsIndex)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, 0, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	// If index doesn't exist, return empty
	if resp.StatusCode == http.StatusNotFound {
		return []Signal{}, 0, nil
	}

	respBody, _ := io.ReadAll(resp.Body)
	var esResp struct {
		Hits struct {
			Total struct {
				Value int `json:"value"`
			} `json:"total"`
			Hits []struct {
				ID     string                 `json:"_id"`
				Source map[string]interface{} `json:"_source"`
			} `json:"hits"`
		} `json:"hits"`
	}
	if err := json.Unmarshal(respBody, &esResp); err != nil {
		return []Signal{}, 0, nil
	}

	signals := make([]Signal, 0, len(esResp.Hits.Hits))
	for _, hit := range esResp.Hits.Hits {
		sig := sourceToSignal(hit.ID, hit.Source)
		signals = append(signals, sig)
	}

	return signals, esResp.Hits.Total.Value, nil
}

// UpdateSignalStatus updates the status of one or more signals by IDs.
func (s *SignalsService) UpdateSignalStatus(ids []string, status SignalStatus) error {
	query := map[string]interface{}{
		"ids": map[string]interface{}{"values": ids},
	}
	script := map[string]interface{}{
		"source": "ctx._source['signal.status'] = params.status",
		"params": map[string]interface{}{"status": string(status)},
	}
	body := map[string]interface{}{
		"query":  query,
		"script": script,
	}

	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_update_by_query?refresh=wait_for", s.esURL, signalsIndex)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	// If index doesn't exist, that's fine
	if resp.StatusCode == http.StatusNotFound {
		return nil
	}
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES returned %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func sourceToSignal(id string, src map[string]interface{}) Signal {
	sig := Signal{ID: id}

	if sigMap, ok := src["signal"].(map[string]interface{}); ok {
		if v, ok := sigMap["status"].(string); ok {
			sig.Status = SignalStatus(v)
		}
		if ruleMap, ok := sigMap["rule"].(map[string]interface{}); ok {
			if v, ok := ruleMap["id"].(string); ok {
				sig.RuleID = v
			}
			if v, ok := ruleMap["name"].(string); ok {
				sig.RuleName = v
			}
			if v, ok := ruleMap["severity"].(string); ok {
				sig.Severity = Severity(v)
			}
			if v, ok := ruleMap["risk_score"].(float64); ok {
				sig.RiskScore = int(v)
			}
			if v, ok := ruleMap["description"].(string); ok {
				sig.Description = v
			}
		}
	}

	if ts, ok := src["@timestamp"].(string); ok {
		if t, err := time.Parse(time.RFC3339, ts); err == nil {
			sig.Timestamp = t
		}
	}

	// host info
	if hostMap, ok := src["host"].(map[string]interface{}); ok {
		if v, ok := hostMap["name"].(string); ok {
			sig.HostName = v
		}
	}

	// user info
	if userMap, ok := src["user"].(map[string]interface{}); ok {
		if v, ok := userMap["name"].(string); ok {
			sig.UserName = v
		}
	}

	// source/dest network
	if sourceMap, ok := src["source"].(map[string]interface{}); ok {
		if v, ok := sourceMap["ip"].(string); ok {
			sig.SourceIP = v
		}
	}
	if destMap, ok := src["destination"].(map[string]interface{}); ok {
		if v, ok := destMap["ip"].(string); ok {
			sig.DestIP = v
		}
	}

	return sig
}

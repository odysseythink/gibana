// internal/stackalerts/index_threshold.go
package stackalerts

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// IndexThresholdRuleType checks whether an ES query result count crosses a threshold.
func indexThresholdRuleType(esURL string, client *http.Client, esUser, esPass string) *RuleType {
	return &RuleType{
		ID:   ".index-threshold",
		Name: "Index threshold",
		Execute: func(params map[string]interface{}) (bool, string, error) {
			index, _ := params["index"].(string)
			if index == "" {
				return false, "", fmt.Errorf("index is required")
			}
			thresholdRaw, _ := params["threshold"].(float64)
			threshold := int(thresholdRaw)
			comparator, _ := params["comparator"].(string)
			if comparator == "" {
				comparator = "gt"
			}
			timeWindowMins, _ := params["timeWindowMinutes"].(float64)
			if timeWindowMins == 0 {
				timeWindowMins = 5
			}

			query := map[string]interface{}{
				"query": map[string]interface{}{
					"range": map[string]interface{}{
						"@timestamp": map[string]interface{}{
							"gte": fmt.Sprintf("now-%dm", int(timeWindowMins)),
						},
					},
				},
				"size": 0,
			}

			// Optionally filter with a user query
			if q, ok := params["query"].(string); ok && q != "" {
				query["query"] = map[string]interface{}{
					"bool": map[string]interface{}{
						"must": []interface{}{
							query["query"],
							map[string]interface{}{
								"query_string": map[string]interface{}{"query": q},
							},
						},
					},
				}
			}

			data, _ := json.Marshal(query)
			req, _ := http.NewRequest(http.MethodPost,
				fmt.Sprintf("%s/%s/_count", esURL, index), bytes.NewReader(data))
			req.Header.Set("Content-Type", "application/json")
			if esUser != "" {
				req.SetBasicAuth(esUser, esPass)
			}

			resp, err := client.Do(req)
			if err != nil {
				return false, "", fmt.Errorf("index-threshold: ES request failed: %w", err)
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			var result struct {
				Count int `json:"count"`
			}
			json.Unmarshal(body, &result)

			count := result.Count
			var firing bool
			switch comparator {
			case "gt":
				firing = count > threshold
			case "lt":
				firing = count < threshold
			case "gte":
				firing = count >= threshold
			case "lte":
				firing = count <= threshold
			case "eq":
				firing = count == threshold
			default:
				firing = count > threshold
			}

			msg := fmt.Sprintf("count=%d %s threshold=%d", count, comparator, threshold)
			return firing, msg, nil
		},
	}
}

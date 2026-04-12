// internal/stackalerts/es_query.go
package stackalerts

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// ESQueryRuleType alerts on ES query match (any hits = firing).
func esQueryRuleType(esURL string, client *http.Client, esUser, esPass string) *RuleType {
	return &RuleType{
		ID:   ".es-query",
		Name: "Elasticsearch query",
		Execute: func(params map[string]interface{}) (bool, string, error) {
			index, _ := params["index"].(string)
			if index == "" {
				return false, "", fmt.Errorf("es-query: index is required")
			}
			var queryBody map[string]interface{}
			if qb, ok := params["esQuery"].(map[string]interface{}); ok {
				queryBody = qb
			} else {
				queryBody = map[string]interface{}{"match_all": map[string]interface{}{}}
			}

			sizeRaw, _ := params["size"].(float64)
			size := int(sizeRaw)
			if size == 0 {
				size = 10
			}

			body := map[string]interface{}{
				"query": queryBody,
				"size":  size,
			}
			data, _ := json.Marshal(body)
			req, _ := http.NewRequest(http.MethodPost,
				fmt.Sprintf("%s/%s/_search", esURL, index), bytes.NewReader(data))
			req.Header.Set("Content-Type", "application/json")
			if esUser != "" {
				req.SetBasicAuth(esUser, esPass)
			}

			resp, err := client.Do(req)
			if err != nil {
				return false, "", fmt.Errorf("es-query: request failed: %w", err)
			}
			defer resp.Body.Close()
			respBody, _ := io.ReadAll(resp.Body)

			var result struct {
				Hits struct {
					Total struct {
						Value int `json:"value"`
					} `json:"total"`
				} `json:"hits"`
			}
			json.Unmarshal(respBody, &result)

			count := result.Hits.Total.Value
			firing := count > 0
			msg := fmt.Sprintf("query matched %d documents", count)
			return firing, msg, nil
		},
	}
}

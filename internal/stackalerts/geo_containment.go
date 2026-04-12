// internal/stackalerts/geo_containment.go
package stackalerts

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

// GeoContainmentRuleType alerts when a tracked entity enters or exits a geo boundary.
func geoContainmentRuleType(esURL string, client *http.Client, esUser, esPass string) *RuleType {
	return &RuleType{
		ID:   ".geo-containment",
		Name: "Geo containment",
		Execute: func(params map[string]interface{}) (bool, string, error) {
			index, _ := params["index"].(string)
			if index == "" {
				return false, "", fmt.Errorf("geo-containment: index is required")
			}
			geoField, _ := params["geoField"].(string)
			if geoField == "" {
				geoField = "location"
			}
			boundaryIndex, _ := params["boundaryIndex"].(string)
			if boundaryIndex == "" {
				boundaryIndex = index
			}

			// Simplified: query for any geo_shape intersection
			// Real implementation would track entity movement across polygon boundaries.
			boundaryGeoShape, ok := params["boundary"].(map[string]interface{})
			if !ok {
				return false, "no boundary defined", nil
			}

			query := map[string]interface{}{
				"query": map[string]interface{}{
					"geo_shape": map[string]interface{}{
						geoField: map[string]interface{}{
							"shape":    boundaryGeoShape,
							"relation": "within",
						},
					},
				},
				"size": 0,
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
				return false, "", fmt.Errorf("geo-containment: request failed: %w", err)
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)

			var result struct {
				Count int `json:"count"`
			}
			json.Unmarshal(body, &result)

			firing := result.Count > 0
			msg := fmt.Sprintf("%d entities within geo boundary", result.Count)
			return firing, msg, nil
		},
	}
}

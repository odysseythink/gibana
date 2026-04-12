// internal/connectors/servicenow.go
package connectors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/odysseythink/gibana/internal/actions"
)

func servicenowType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".servicenow",
		Name: "ServiceNow ITSM",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			apiURL, _ := config["apiUrl"].(string)
			if apiURL == "" {
				return nil, fmt.Errorf("servicenow: apiUrl is required")
			}
			username, _ := secrets["username"].(string)
			password, _ := secrets["password"].(string)

			shortDescription, _ := params["shortDescription"].(string)
			if shortDescription == "" {
				return nil, fmt.Errorf("servicenow: shortDescription is required")
			}
			description, _ := params["description"].(string)
			severity, _ := params["severity"].(string)
			if severity == "" {
				severity = "3"
			}

			payload := map[string]interface{}{
				"short_description": shortDescription,
				"description":       description,
				"severity":          severity,
			}
			data, _ := json.Marshal(payload)
			url := apiURL + "/api/now/table/incident"
			req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("Accept", "application/json")
			if username != "" {
				req.SetBasicAuth(username, password)
			}

			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				return nil, fmt.Errorf("servicenow: request failed: %w", err)
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			if resp.StatusCode >= 400 {
				return nil, fmt.Errorf("servicenow: returned %d: %s", resp.StatusCode, string(body))
			}
			var result map[string]interface{}
			json.Unmarshal(body, &result)
			return result, nil
		},
	}
}

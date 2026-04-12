// internal/connectors/jira.go
package connectors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/odysseythink/gibana/internal/actions"
)

func jiraType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".jira",
		Name: "Jira",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			apiURL, _ := config["apiUrl"].(string)
			if apiURL == "" {
				return nil, fmt.Errorf("jira: apiUrl is required")
			}
			projectKey, _ := config["projectKey"].(string)
			if projectKey == "" {
				return nil, fmt.Errorf("jira: projectKey is required")
			}
			email, _ := secrets["email"].(string)
			token, _ := secrets["apiToken"].(string)

			summary, _ := params["summary"].(string)
			if summary == "" {
				return nil, fmt.Errorf("jira: summary is required")
			}
			description, _ := params["description"].(string)
			issueType, _ := params["issueType"].(string)
			if issueType == "" {
				issueType = "Task"
			}

			payload := map[string]interface{}{
				"fields": map[string]interface{}{
					"project":     map[string]interface{}{"key": projectKey},
					"summary":     summary,
					"description": description,
					"issuetype":   map[string]interface{}{"name": issueType},
				},
			}
			data, _ := json.Marshal(payload)
			req, _ := http.NewRequest(http.MethodPost, apiURL+"/rest/api/2/issue", bytes.NewReader(data))
			req.Header.Set("Content-Type", "application/json")
			if email != "" && token != "" {
				req.SetBasicAuth(email, token)
			}

			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				return nil, fmt.Errorf("jira: request failed: %w", err)
			}
			defer resp.Body.Close()
			body, _ := io.ReadAll(resp.Body)
			if resp.StatusCode >= 400 {
				return nil, fmt.Errorf("jira: returned %d: %s", resp.StatusCode, string(body))
			}
			var result map[string]interface{}
			json.Unmarshal(body, &result)
			return result, nil
		},
	}
}

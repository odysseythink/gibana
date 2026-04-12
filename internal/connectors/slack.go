// internal/connectors/slack.go
package connectors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/odysseythink/gibana/internal/actions"
)

func slackType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".slack",
		Name: "Slack",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			webhookURL, _ := secrets["webhookUrl"].(string)
			if webhookURL == "" {
				webhookURL, _ = config["webhookUrl"].(string)
			}
			if webhookURL == "" {
				return nil, fmt.Errorf("slack: webhookUrl is required")
			}
			message, _ := params["message"].(string)
			if message == "" {
				return nil, fmt.Errorf("slack: message is required")
			}
			payload := map[string]interface{}{"text": message}
			data, _ := json.Marshal(payload)
			resp, err := http.Post(webhookURL, "application/json", bytes.NewReader(data))
			if err != nil {
				return nil, fmt.Errorf("slack: request failed: %w", err)
			}
			defer resp.Body.Close()
			if resp.StatusCode >= 400 {
				return nil, fmt.Errorf("slack: webhook returned %d", resp.StatusCode)
			}
			return map[string]interface{}{"status": resp.StatusCode}, nil
		},
	}
}

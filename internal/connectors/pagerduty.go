// internal/connectors/pagerduty.go
package connectors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/odysseythink/gibana/internal/actions"
)

func pagerdutyType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".pagerduty",
		Name: "PagerDuty",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			routingKey, _ := secrets["routingKey"].(string)
			if routingKey == "" {
				routingKey, _ = config["routingKey"].(string)
			}
			if routingKey == "" {
				return nil, fmt.Errorf("pagerduty: routingKey is required")
			}

			summary, _ := params["summary"].(string)
			if summary == "" {
				summary = "Alert triggered"
			}
			severity, _ := params["severity"].(string)
			if severity == "" {
				severity = "error"
			}
			eventAction, _ := params["eventAction"].(string)
			if eventAction == "" {
				eventAction = "trigger"
			}

			payload := map[string]interface{}{
				"routing_key":  routingKey,
				"event_action": eventAction,
				"payload": map[string]interface{}{
					"summary":  summary,
					"severity": severity,
					"source":   "gibana",
				},
			}
			data, _ := json.Marshal(payload)
			req, _ := http.NewRequest(http.MethodPost, "https://events.pagerduty.com/v2/enqueue", bytes.NewReader(data))
			req.Header.Set("Content-Type", "application/json")

			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				return nil, fmt.Errorf("pagerduty: request failed: %w", err)
			}
			defer resp.Body.Close()
			if resp.StatusCode >= 400 {
				return nil, fmt.Errorf("pagerduty: returned %d", resp.StatusCode)
			}
			return map[string]interface{}{"status": resp.StatusCode}, nil
		},
	}
}

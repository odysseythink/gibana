// internal/connectors/webhook.go
package connectors

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/odysseythink/gibana/internal/actions"
)

func webhookType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".webhook",
		Name: "Webhook",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			url, _ := config["url"].(string)
			if url == "" {
				return nil, fmt.Errorf("webhook: url is required")
			}
			method, _ := config["method"].(string)
			if method == "" {
				method = "POST"
			}
			body, _ := params["body"].(string)
			if body == "" {
				body, _ = config["body"].(string)
			}

			req, err := http.NewRequest(strings.ToUpper(method), url, bytes.NewBufferString(body))
			if err != nil {
				return nil, fmt.Errorf("webhook: invalid request: %w", err)
			}

			// Apply headers from config
			if headers, ok := config["headers"].(map[string]interface{}); ok {
				for k, v := range headers {
					req.Header.Set(k, fmt.Sprintf("%v", v))
				}
			}
			if req.Header.Get("Content-Type") == "" {
				req.Header.Set("Content-Type", "application/json")
			}

			// Basic auth from secrets
			user, _ := secrets["user"].(string)
			pass, _ := secrets["password"].(string)
			if user != "" {
				req.SetBasicAuth(user, pass)
			}

			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				return nil, fmt.Errorf("webhook: request failed: %w", err)
			}
			defer resp.Body.Close()
			respBody, _ := io.ReadAll(resp.Body)
			if resp.StatusCode >= 400 {
				return nil, fmt.Errorf("webhook: returned %d: %s", resp.StatusCode, string(respBody))
			}
			return map[string]interface{}{"status": resp.StatusCode, "body": string(respBody)}, nil
		},
	}
}

// internal/connectors/email.go
package connectors

import (
	"fmt"
	"net"
	"net/smtp"
	"strings"

	"github.com/odysseythink/gibana/internal/actions"
)

func emailType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".email",
		Name: "Email",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			host, _ := config["host"].(string)
			if host == "" {
				return nil, fmt.Errorf("email: host is required")
			}
			portRaw, _ := config["port"].(float64)
			port := int(portRaw)
			if port == 0 {
				port = 587
			}
			from, _ := config["from"].(string)
			user, _ := secrets["user"].(string)
			pass, _ := secrets["password"].(string)

			to, _ := params["to"].(string)
			subject, _ := params["subject"].(string)
			message, _ := params["message"].(string)

			if to == "" || subject == "" {
				return nil, fmt.Errorf("email: to and subject are required")
			}

			addr := fmt.Sprintf("%s:%d", host, port)
			var auth smtp.Auth
			if user != "" {
				auth = smtp.PlainAuth("", user, pass, host)
			}

			headers := strings.Join([]string{
				"From: " + from,
				"To: " + to,
				"Subject: " + subject,
				"MIME-Version: 1.0",
				"Content-Type: text/plain; charset=UTF-8",
				"",
				message,
			}, "\r\n")

			toAddrs := strings.Split(to, ",")
			err := smtp.SendMail(addr, auth, from, toAddrs, []byte(headers))
			if err != nil {
				// Check if it's just a local network issue in dev/test
				if _, isNetErr := err.(*net.OpError); isNetErr {
					return nil, fmt.Errorf("email: connection failed: %w", err)
				}
				return nil, fmt.Errorf("email: send failed: %w", err)
			}
			return map[string]interface{}{"sent": true}, nil
		},
	}
}

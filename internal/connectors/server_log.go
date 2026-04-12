// internal/connectors/server_log.go
package connectors

import (
	"fmt"
	"log/slog"

	"github.com/odysseythink/gibana/internal/actions"
)

func serverLogType() *actions.ActionType {
	return &actions.ActionType{
		ID:   ".server-log",
		Name: "Server log",
		Execute: func(config, secrets, params map[string]interface{}) (map[string]interface{}, error) {
			level, _ := params["level"].(string)
			message, _ := params["message"].(string)
			if message == "" {
				message = fmt.Sprintf("%v", params)
			}
			switch level {
			case "error":
				slog.Error(message)
			case "warn", "warning":
				slog.Warn(message)
			case "debug":
				slog.Debug(message)
			default:
				slog.Info(message)
			}
			return map[string]interface{}{"logged": true}, nil
		},
	}
}

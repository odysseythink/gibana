// internal/connectors/index.go
package connectors

import "github.com/odysseythink/gibana/internal/actions"

// RegisterAll registers all built-in connector types with the actions framework.
func RegisterAll() {
	actions.RegisterType(serverLogType())
	actions.RegisterType(slackType())
	actions.RegisterType(webhookType())
	actions.RegisterType(emailType())
	actions.RegisterType(pagerdutyType())
	actions.RegisterType(jiraType())
	actions.RegisterType(servicenowType())
}

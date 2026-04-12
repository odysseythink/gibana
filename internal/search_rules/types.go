// internal/search_rules/types.go
package search_rules

// QueryRule represents a single rule within a ruleset.
type QueryRule struct {
	RuleID   string                 `json:"rule_id"`
	Type     string                 `json:"type"` // "pinned" or "exclude"
	Priority int                    `json:"priority"`
	Actions  []QueryRuleAction      `json:"actions,omitempty"`
	Criteria []QueryRuleCriterion   `json:"criteria,omitempty"`
}

// QueryRuleAction defines what happens when a rule matches (e.g. pin a document).
type QueryRuleAction struct {
	Operation string                 `json:"operation"` // "ids" or "docs"
	IDs       []string               `json:"ids,omitempty"`
	Docs      []map[string]interface{} `json:"docs,omitempty"`
}

// QueryRuleCriterion defines when a rule applies.
type QueryRuleCriterion struct {
	Type    string      `json:"type"`    // "exact", "contains", "prefix", etc.
	Metadata string     `json:"metadata"` // e.g. "query_string"
	Values  interface{} `json:"values"`
}

// Ruleset is the top-level container for query rules.
type Ruleset struct {
	RulesetID string      `json:"ruleset_id"`
	Rules     []QueryRule `json:"rules"`
}

// internal/stackalerts/types.go
package stackalerts

import "sync"

// RuleType defines a stack alert rule type that can be registered.
type RuleType struct {
	ID   string
	Name string
	// Execute evaluates the rule. Returns (firing, message, error).
	Execute func(params map[string]interface{}) (bool, string, error)
}

// ruleTypeRegistry is the global registry for stack alert rule types.
var (
	ruleTypeMu    sync.RWMutex
	ruleTypeStore = map[string]*RuleType{}
)

// RegisterRuleType adds a rule type to the global stack alerts registry.
func RegisterRuleType(rt *RuleType) {
	ruleTypeMu.Lock()
	defer ruleTypeMu.Unlock()
	ruleTypeStore[rt.ID] = rt
}

// GetRuleType returns a registered rule type by ID.
func GetRuleType(id string) (*RuleType, bool) {
	ruleTypeMu.RLock()
	defer ruleTypeMu.RUnlock()
	rt, ok := ruleTypeStore[id]
	return rt, ok
}

// ListRuleTypes returns all registered stack alert rule types.
func ListRuleTypes() []*RuleType {
	ruleTypeMu.RLock()
	defer ruleTypeMu.RUnlock()
	types := make([]*RuleType, 0, len(ruleTypeStore))
	for _, rt := range ruleTypeStore {
		types = append(types, rt)
	}
	return types
}

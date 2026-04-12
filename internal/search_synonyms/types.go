// internal/search_synonyms/types.go
package search_synonyms

// SynonymRule is a single synonym mapping.
type SynonymRule struct {
	ID       string   `json:"id"`
	Synonyms []string `json:"synonyms"` // e.g. ["hello", "hi", "hey"] or ["ipod => i-pod"]
}

// SynonymSet groups multiple synonym rules under one set ID.
type SynonymSet struct {
	ID    string        `json:"id"`
	Count int           `json:"count"`
	Rules []SynonymRule `json:"synonyms_set,omitempty"`
}

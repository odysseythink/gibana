// internal/savedobj/types.go
package savedobj

import "time"

type SavedObject struct {
	ID         string                 `json:"id"`
	Type       string                 `json:"type"`
	Attributes map[string]interface{} `json:"attributes"`
	References []Reference            `json:"references,omitempty"`
	Namespace  string                 `json:"namespaces,omitempty"`
	UpdatedAt  time.Time              `json:"updated_at"`
	Version    string                 `json:"version,omitempty"`
}

type Reference struct {
	Type string `json:"type"`
	ID   string `json:"id"`
	Name string `json:"name"`
}

type FindOptions struct {
	Type      string `json:"type"`
	Search    string `json:"search"`
	Page      int    `json:"page"`
	PerPage   int    `json:"perPage"`
	SortField string `json:"sortField"`
	SortOrder string `json:"sortOrder"`
}

type FindResponse struct {
	SavedObjects []SavedObject `json:"saved_objects"`
	Total        int           `json:"total"`
	Page         int           `json:"page"`
	PerPage      int           `json:"per_page"`
}

type BulkGetItem struct {
	Type string `json:"type"`
	ID   string `json:"id"`
}

type ImportResponse struct {
	Success      bool          `json:"success"`
	SuccessCount int           `json:"successCount"`
	Errors       []ImportError `json:"errors,omitempty"`
}

type ImportError struct {
	ID    string `json:"id"`
	Type  string `json:"type"`
	Error struct {
		Message string `json:"message"`
	} `json:"error"`
}

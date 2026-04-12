// internal/watcher/types.go
package watcher

// Watch represents an Elasticsearch Watcher watch definition.
type Watch struct {
	ID     string                 `json:"id"`
	Status map[string]interface{} `json:"status,omitempty"`
	Watch  map[string]interface{} `json:"watch,omitempty"`
}

// WatchHistoryEntry represents a single execution record from .watcher-history*.
type WatchHistoryEntry struct {
	WatchID     string                 `json:"watchId"`
	State       string                 `json:"state"`
	TriggeredAt string                 `json:"triggeredAt,omitempty"`
	Result      map[string]interface{} `json:"result,omitempty"`
}

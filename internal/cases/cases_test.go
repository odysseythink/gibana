// internal/cases/cases_test.go
package cases

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
)

// setupMockES returns a tiny in-memory ES stub that implements the subset of
// the savedobj.Store contract that cases actually exercises: PUT _doc, GET
// _doc, DELETE _doc, POST _search.
func setupMockES() (*savedobj.Store, func()) {
	docs := map[string]map[string]interface{}{}
	var mu sync.Mutex

	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()

		switch {
		case r.Method == http.MethodPut && r.URL.Path == "/.kibana":
			w.WriteHeader(http.StatusOK)
			w.Write([]byte(`{"acknowledged":true}`))

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			docs[id] = body
			w.Write([]byte(`{"_id":"` + id + `","_seq_no":1,"_primary_term":1,"result":"created"}`))

		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			doc, ok := docs[id]
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				w.Write([]byte(`{"found":false}`))
				return
			}
			resp := map[string]interface{}{
				"_id":           id,
				"_source":       doc,
				"found":         true,
				"_seq_no":       1,
				"_primary_term": 1,
			}
			json.NewEncoder(w).Encode(resp)

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			delete(docs, id)
			w.Write([]byte(`{"result":"deleted"}`))

		case r.Method == http.MethodPost && r.URL.Path == "/.kibana/_search":
			// Parse request body to extract type filter
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			wantType := ""
			if q, ok := body["query"].(map[string]interface{}); ok {
				if b, ok := q["bool"].(map[string]interface{}); ok {
					if f, ok := b["filter"].([]interface{}); ok {
						for _, fi := range f {
							if m, ok := fi.(map[string]interface{}); ok {
								if t, ok := m["term"].(map[string]interface{}); ok {
									if v, ok := t["type"].(string); ok {
										wantType = v
									}
								}
							}
						}
					}
				}
			}

			var hits []map[string]interface{}
			for id, doc := range docs {
				docType, _ := doc["type"].(string)
				if wantType == "" || docType == wantType {
					hits = append(hits, map[string]interface{}{
						"_id":     id,
						"_source": doc,
					})
				}
			}
			resp := map[string]interface{}{
				"hits": map[string]interface{}{
					"total": map[string]interface{}{"value": len(hits)},
					"hits":  hits,
				},
			}
			json.NewEncoder(w).Encode(resp)

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))

	store := savedobj.NewStore(ts.URL, ts.Client(), "", "")
	return store, ts.Close
}

func TestCreateAndGet(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	created, err := svc.Create("default", "alice", &Case{
		Title:       "First case",
		Description: "Something happened",
		Severity:    SeverityHigh,
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if created.Status != StatusOpen {
		t.Errorf("expected open status, got %s", created.Status)
	}
	if created.CreatedBy != "alice" {
		t.Errorf("expected alice, got %s", created.CreatedBy)
	}
	if created.CreatedAt.IsZero() {
		t.Error("expected createdAt to be set")
	}

	got, err := svc.Get("default", created.ID)
	if err != nil {
		t.Fatalf("get: %v", err)
	}
	if got.Title != "First case" {
		t.Errorf("unexpected title: %s", got.Title)
	}
}

func TestListCases(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	svc.Create("default", "alice", &Case{Title: "Case A"})
	svc.Create("default", "alice", &Case{Title: "Case B"})

	list, err := svc.List("default")
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(list) != 2 {
		t.Errorf("expected 2 cases, got %d", len(list))
	}
}

func TestCloseCase(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	created, _ := svc.Create("default", "", &Case{Title: "Closable"})

	created.Status = StatusClosed
	updated, err := svc.Update("default", created)
	if err != nil {
		t.Fatalf("update: %v", err)
	}
	if updated.ClosedAt == nil {
		t.Error("expected closedAt to be set on close")
	}

	// Re-open
	updated.Status = StatusOpen
	reopened, _ := svc.Update("default", updated)
	if reopened.ClosedAt != nil {
		t.Error("expected closedAt to be cleared on reopen")
	}
}

func TestComments(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	caseObj, _ := svc.Create("default", "", &Case{Title: "With comments"})

	_, err := svc.AddComment("default", "bob", &Comment{
		CaseID: caseObj.ID,
		Body:   "First comment",
	})
	if err != nil {
		t.Fatalf("add comment: %v", err)
	}

	svc.AddComment("default", "alice", &Comment{
		CaseID: caseObj.ID,
		Body:   "Second comment",
	})

	comments, err := svc.ListComments("default", caseObj.ID)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(comments) != 2 {
		t.Errorf("expected 2 comments, got %d", len(comments))
	}
	if comments[0].Body != "First comment" {
		t.Errorf("expected comments sorted oldest-first, got: %s", comments[0].Body)
	}
}

func TestCannotCreateEmptyCase(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	_, err := svc.Create("default", "", &Case{})
	if err == nil {
		t.Fatal("expected error for empty title")
	}
}

// TestUpdatePreservesAuthor guards against an author-spoofing regression: a
// client must not be able to rewrite CreatedBy or CreatedAt via Update. The
// server loads the stored record and copies those fields back onto the incoming
// struct before persisting.
func TestUpdatePreservesAuthor(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	if _, err := svc.Create("default", "alice", &Case{Title: "Original"}); err != nil {
		t.Fatalf("create: %v", err)
	}
	// Re-read from the store so we compare against what's actually persisted
	// (attributes are serialized with RFC3339, which truncates sub-seconds).
	list, err := svc.List("default")
	if err != nil || len(list) != 1 {
		t.Fatalf("list after create: err=%v len=%d", err, len(list))
	}
	stored := list[0]
	storedCreatedAt := stored.CreatedAt

	// Client-supplied update attempting to spoof both fields.
	spoofEpoch := time.Unix(0, 0).UTC()
	spoofed := &Case{
		ID:        stored.ID,
		Title:     "Still original",
		Severity:  SeverityHigh,
		Status:    StatusInProgress,
		CreatedBy: "attacker",
		CreatedAt: spoofEpoch,
	}
	updated, err := svc.Update("default", spoofed)
	if err != nil {
		t.Fatalf("update: %v", err)
	}
	if updated.CreatedBy != "alice" {
		t.Errorf("CreatedBy was overwritten by client: got %q, want %q", updated.CreatedBy, "alice")
	}
	if updated.CreatedAt.Equal(spoofEpoch) {
		t.Errorf("CreatedAt was overwritten with spoofed epoch: got %v", updated.CreatedAt)
	}
	if !updated.CreatedAt.Equal(storedCreatedAt) {
		t.Errorf("CreatedAt drifted from original: got %v, want %v", updated.CreatedAt, storedCreatedAt)
	}

	// Re-read from store to confirm persistence (not just in-memory).
	reread, err := svc.Get("default", stored.ID)
	if err != nil {
		t.Fatalf("get after update: %v", err)
	}
	if reread.CreatedBy != "alice" {
		t.Errorf("persisted CreatedBy was spoofed: got %q", reread.CreatedBy)
	}
	if reread.CreatedAt.Equal(spoofEpoch) {
		t.Errorf("persisted CreatedAt was overwritten with spoofed epoch: got %v", reread.CreatedAt)
	}
	if !reread.CreatedAt.Equal(storedCreatedAt) {
		t.Errorf("persisted CreatedAt drifted from original: got %v, want %v", reread.CreatedAt, storedCreatedAt)
	}
	// And confirm the legitimate mutable fields did update.
	if reread.Title != "Still original" || reread.Severity != SeverityHigh || reread.Status != StatusInProgress {
		t.Errorf("legitimate update fields were lost: %+v", reread)
	}
}

// TestUpdateNonExistentReturnsNotFound guards against silent create-on-update:
// savedobj.Store.Update is PUT _doc which would otherwise create an arbitrary ID.
// Service.Update now pre-checks existence via Get and returns the "not found" error.
func TestUpdateNonExistentReturnsNotFound(t *testing.T) {
	store, cleanup := setupMockES()
	defer cleanup()
	svc := NewService(store)

	_, err := svc.Update("default", &Case{
		ID:    "ghost",
		Title: "Ghost case",
	})
	if err == nil {
		t.Fatal("expected error updating non-existent case, got nil")
	}
	if !strings.Contains(err.Error(), "not found") {
		t.Errorf("expected 'not found' error, got: %v", err)
	}

	// Confirm no ghost document was created as a side effect.
	if _, err := svc.Get("default", "ghost"); err == nil {
		t.Error("expected Get on ghost ID to fail, but it succeeded")
	}
}

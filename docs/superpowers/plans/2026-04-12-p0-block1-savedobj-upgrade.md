# P₀ Block 1 — `savedobj` Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `internal/savedobj` from a basic CRUD store into the foundation that all subsequent P₀ blocks will build on, adding per-type migrations, optimistic concurrency via `if_seq_no`, bulk operations, extended `Find` filters, and a reference-graph helper — without regressing any existing gibana feature.

**Architecture:** Incremental, test-first. Current `savedobj.Store` (see `internal/savedobj/store.go`) stays at its current call surface and public types are additive. Migrations are declared per-type at init time and applied on every read + write. Optimistic concurrency reuses the existing `Version` string (`"<seq_no>-<primary_term>"`) by parsing it into an `if_seq_no` + `if_primary_term` query parameter pair on `Update`. Bulk ops go through ES `_bulk` / `_mget` APIs. `Find` gains a typed filter envelope instead of ad-hoc query-string parsing. All new work lives in the `internal/savedobj` package; no external package changes.

**Tech Stack:** Go 1.25, `github.com/go-chi/chi/v5`, `github.com/google/uuid`, stdlib `net/http` + `encoding/json` + `net/http/httptest`. No new dependencies introduced.

**Scope boundary:** This plan implements **only Block 1 of P₀**. It does NOT touch `internal/alerts`, `internal/uptime`, `internal/proxy`, the security package, handlers beyond `savedobj/handlers.go`, or any frontend code. Those belong to other P₀ blocks, each with its own plan. This plan ends when all savedobj tests (including the new ones) are green and the existing `make test` passes on the full `./...` target without regression.

**Reference spec:** `gibana/docs/superpowers/specs/2026-04-11-100pct-kibana-parity-roadmap-design.md` §2.2 row 1 (savedobj upgrade).

---

## File Structure

All paths relative to repository root (`/Users/ranwei/workspace/go_work/kibana_rewrite/gibana`).

### Modified files

| Path | Responsibility change |
|---|---|
| `internal/savedobj/types.go` | Add `TypeVersion int` on `SavedObject`; add `BulkOperation`, `BulkResult`, `BulkError` types; extend `FindOptions` with `Types []string`, `UpdatedAtFrom`/`UpdatedAtTo time.Time`, and `MinTypeVersion int`. |
| `internal/savedobj/store.go` | Accept a `*Registry` in `NewStore`. Wire migration invocation into `Get`, `Find`, `Create`, `Update`. Enforce `if_seq_no`/`if_primary_term` on `Update`. Add `BulkCreate`, `BulkUpdate`, `BulkDelete`, `BulkGet` methods. Rewrite `Find` to use the new filter envelope and to populate `References` in returned objects. Add `ErrConflict`, `ErrNotFound` sentinel errors. |
| `internal/savedobj/store_test.go` | Extend `setupMockES` to handle `_bulk`, `_mget`, and the new `Find` query shapes. Add tests for each new feature. |
| `internal/savedobj/handlers.go` | Update `HandleFind` to translate the new query-string parameters into the new `FindOptions` struct. Propagate `ErrConflict` → HTTP 409 on `HandleUpdate`. No new endpoints. |

### New files

| Path | Responsibility |
|---|---|
| `internal/savedobj/migrations.go` | Migration chain type + `Registry` that maps `typeName → []Migration` (one per version step). Provides `Apply(obj *SavedObject) error` which walks the chain from the object's current `TypeVersion` to the type's latest version, invoking each migration in order. |
| `internal/savedobj/migrations_test.go` | Unit tests for `Registry.Apply` covering: no-migration type, single-step migration, multi-step migration, unknown-type passthrough, migration error propagation. |
| `internal/savedobj/references.go` | Reference-graph helpers. `ExtractReferences(obj SavedObject) []Reference` (already field on struct, helper for consistency). `FindReferencedBy(store *Store, namespace, refType, refID string) ([]SavedObject, error)` — reverse lookup: "what objects reference X". `DetectReferenceCycle(graph map[string][]string) []string` for reference validation. |
| `internal/savedobj/references_test.go` | Unit tests for reference helpers. |
| `internal/savedobj/errors.go` | Sentinel errors: `ErrNotFound`, `ErrConflict`, `ErrMigrationFailed`. Small file but isolated so `errors.Is` callers have stable import path. |

### Files deliberately NOT touched

- `internal/alerts/*` — Block 2.
- `internal/uptime/*` — Block 2.
- `internal/proxy/*` — Block 3.
- `internal/server/router.go` — no route shape changes.
- Everything under `frontend/` — Block 5.
- `cmd/gibana/main.go` — `NewStore` signature change handled via constructor default (see Task 2).

---

## Task-by-task implementation

### Task 1: Extend `types.go` with new fields and bulk types

**Files:**
- Modify: `internal/savedobj/types.go`

- [ ] **Step 1: Write the updated type definitions**

Replace the entire contents of `internal/savedobj/types.go` with:

```go
// internal/savedobj/types.go
package savedobj

import "time"

// SavedObject is the in-memory representation of a persisted object in the
// .kibana index. TypeVersion is the migration version of the record AS STORED;
// readers call the migration registry to bring it up to the latest declared
// version for its type before returning it to callers.
type SavedObject struct {
	ID          string                 `json:"id"`
	Type        string                 `json:"type"`
	TypeVersion int                    `json:"type_version"`
	Attributes  map[string]interface{} `json:"attributes"`
	References  []Reference            `json:"references,omitempty"`
	Namespace   string                 `json:"namespaces,omitempty"`
	UpdatedAt   time.Time              `json:"updated_at"`
	Version     string                 `json:"version,omitempty"` // "<seq_no>-<primary_term>"
}

type Reference struct {
	Type string `json:"type"`
	ID   string `json:"id"`
	Name string `json:"name"`
}

// FindOptions is the typed filter envelope used by Store.Find.
// All fields are optional; zero values mean "no filter on that dimension".
type FindOptions struct {
	// Type is the legacy single-type filter. Prefer Types.
	Type string `json:"type,omitempty"`
	// Types filters for objects whose type is in the list. Overrides Type if both set.
	Types []string `json:"types,omitempty"`
	// Search is a simple-query-string against attributes.*
	Search string `json:"search,omitempty"`
	// UpdatedAtFrom/UpdatedAtTo bound the updated_at range (inclusive).
	UpdatedAtFrom time.Time `json:"updated_at_from,omitempty"`
	UpdatedAtTo   time.Time `json:"updated_at_to,omitempty"`
	// MinTypeVersion filters for objects whose stored type_version is >= this.
	// Useful for "show me objects that have been migrated to at least version N".
	MinTypeVersion int    `json:"min_type_version,omitempty"`
	Page           int    `json:"page,omitempty"`
	PerPage        int    `json:"perPage,omitempty"`
	SortField      string `json:"sortField,omitempty"`
	SortOrder      string `json:"sortOrder,omitempty"`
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

// BulkOperation is a single entry in a BulkCreate/BulkUpdate/BulkDelete request.
// Kind is one of "create", "update", "delete".
type BulkOperation struct {
	Kind   string      `json:"kind"`
	Object SavedObject `json:"object"`
}

// BulkResult is returned by all Bulk* methods. Order matches the request order.
type BulkResult struct {
	Items []BulkItemResult `json:"items"`
}

type BulkItemResult struct {
	Kind    string      `json:"kind"`
	Object  SavedObject `json:"object,omitempty"`
	Error   *BulkError  `json:"error,omitempty"`
	Success bool        `json:"success"`
}

type BulkError struct {
	Type    string `json:"type"`
	Reason  string `json:"reason"`
	Status  int    `json:"status"`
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
```

- [ ] **Step 2: Run `go build ./internal/savedobj/...` to verify compilation**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go build ./internal/savedobj/...`
Expected: `store.go` now fails to compile because existing code still references old `FindOptions` shape. That's fine — Task 3 fixes it. At this point only `types.go` needs to compile standalone; it should succeed as a package-level compile check because Go compiles all files together. **This step is expected to FAIL** — record the specific compile errors and carry them to Task 3.

- [ ] **Step 3: Commit (allow-broken-build commit)**

```bash
cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana
git add internal/savedobj/types.go
git commit -m "savedobj: extend types with TypeVersion, bulk, and new FindOptions envelope

Introduces TypeVersion on SavedObject (migration version as stored),
BulkOperation/BulkResult/BulkError for upcoming bulk methods, and extends
FindOptions with Types []string, UpdatedAtFrom/To, MinTypeVersion. This
commit deliberately leaves store.go broken at compile time; Task 3 repairs
it."
```

If the repo has no git initialized (`git rev-parse --show-toplevel` fails), skip the commit and emit a warning: `⚠ gibana is not a git repo — commit skipped. See master spec §5.8 and §5.4.` Continue with the next task.

### Task 2: Introduce the sentinel errors file

**Files:**
- Create: `internal/savedobj/errors.go`

- [ ] **Step 1: Write the errors file**

Create `internal/savedobj/errors.go` with:

```go
// internal/savedobj/errors.go
package savedobj

import "errors"

var (
	// ErrNotFound is returned by Get/Update/Delete when the target object
	// does not exist in the index.
	ErrNotFound = errors.New("savedobj: not found")

	// ErrConflict is returned by Update when the caller's Version does not
	// match the current seq_no/primary_term of the stored document.
	// Callers should fetch, rebase, and retry.
	ErrConflict = errors.New("savedobj: version conflict")

	// ErrMigrationFailed is returned by the migration registry when a
	// migration function returns an error. The underlying error is wrapped.
	ErrMigrationFailed = errors.New("savedobj: migration failed")
)
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go build ./internal/savedobj/errors.go`
Expected: success (this file has no interdependencies yet).

- [ ] **Step 3: Commit**

```bash
git add internal/savedobj/errors.go
git commit -m "savedobj: add sentinel errors ErrNotFound, ErrConflict, ErrMigrationFailed"
```

### Task 3: Rewrite `store.go` to use the new `FindOptions` (minimal change to restore compile)

**Files:**
- Modify: `internal/savedobj/store.go`

This task is scoped narrowly: restore compilation by making `Find` accept the new `FindOptions` without yet adding new filter capabilities. The new capabilities go in Task 8.

- [ ] **Step 1: Replace `Store.Find` signature usage**

Open `internal/savedobj/store.go`. Find the `Find` method (starts around line 216). Replace only the body of the bool-query construction so it reads from the new `FindOptions`. Specifically, locate this block:

```go
func (s *Store) Find(namespace string, opts FindOptions) (*FindResponse, error) {
	s.ensureReady()
	filters := []map[string]interface{}{
		{"term": map[string]interface{}{"namespace": namespace}},
	}
	if opts.Type != "" {
		filters = append(filters, map[string]interface{}{"term": map[string]interface{}{"type": opts.Type}})
	}
```

Replace with:

```go
func (s *Store) Find(namespace string, opts FindOptions) (*FindResponse, error) {
	s.ensureReady()
	filters := []map[string]interface{}{
		{"term": map[string]interface{}{"namespace": namespace}},
	}
	// Prefer Types []string over legacy Type string.
	types := opts.Types
	if len(types) == 0 && opts.Type != "" {
		types = []string{opts.Type}
	}
	if len(types) > 0 {
		filters = append(filters, map[string]interface{}{"terms": map[string]interface{}{"type": types}})
	}
```

Leave the rest of the method unchanged for now. (Task 8 will add UpdatedAt range + MinTypeVersion.)

- [ ] **Step 2: Run `go build ./...`**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go build ./...`
Expected: success. If any caller outside `internal/savedobj` broke because of the `TypeVersion` field addition, fix the caller only enough to compile (zero-value is acceptable because `TypeVersion` defaults to 0).

- [ ] **Step 3: Run existing tests**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/...`
Expected: all existing tests pass. If they fail because `terms` (plural) is sent instead of `term` when Types has 1 element, patch the mock ES in `store_test.go` `setupMockES` to accept both query shapes (Task 8 fully rewrites this).

- [ ] **Step 4: Commit**

```bash
git add internal/savedobj/store.go
git commit -m "savedobj: adapt Find to new FindOptions envelope without behavior change

Accepts FindOptions.Types []string in addition to legacy FindOptions.Type
string. When Types is set, uses ES terms query. Existing test suite remains
green; new filter capabilities (UpdatedAt range, MinTypeVersion) arrive in
Task 8."
```

### Task 4: Migration registry — types and constructor

**Files:**
- Create: `internal/savedobj/migrations.go`
- Create: `internal/savedobj/migrations_test.go`

- [ ] **Step 1: Write the failing test for an empty registry**

Create `internal/savedobj/migrations_test.go` with:

```go
// internal/savedobj/migrations_test.go
package savedobj

import (
	"errors"
	"testing"
)

func TestRegistryApplyOnUnregisteredTypePassthrough(t *testing.T) {
	reg := NewRegistry()
	obj := &SavedObject{Type: "unknown", TypeVersion: 0, Attributes: map[string]interface{}{"k": "v"}}
	if err := reg.Apply(obj); err != nil {
		t.Fatalf("expected no error for unregistered type, got %v", err)
	}
	if obj.TypeVersion != 0 {
		t.Errorf("expected TypeVersion to remain 0, got %d", obj.TypeVersion)
	}
	if obj.Attributes["k"] != "v" {
		t.Errorf("expected attributes untouched, got %v", obj.Attributes)
	}
}
```

- [ ] **Step 2: Run the test to see it fail with "undefined: NewRegistry"**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestRegistryApplyOnUnregisteredTypePassthrough -v`
Expected: compile error `undefined: NewRegistry`.

- [ ] **Step 3: Create `migrations.go` with minimal registry**

Create `internal/savedobj/migrations.go` with:

```go
// internal/savedobj/migrations.go
package savedobj

import "fmt"

// Migration transforms the attributes of a single SavedObject from version
// fromVersion to version fromVersion+1. Migrations must be idempotent enough
// that re-applying them to an already-migrated object is safe (because
// migrations run on every read path).
//
// Return an error to abort the chain; the caller receives ErrMigrationFailed
// wrapping the underlying error.
type Migration func(obj *SavedObject) error

// Registry holds per-type migration chains. typeMigrations[t] is the slice of
// migrations to apply starting at version 0. A chain of length N means the
// latest version is N.
type Registry struct {
	typeMigrations map[string][]Migration
}

func NewRegistry() *Registry {
	return &Registry{typeMigrations: make(map[string][]Migration)}
}

// Register adds a migration for the given type. The first registered migration
// is the 0→1 step, the second is 1→2, and so on.
func (r *Registry) Register(typeName string, mig Migration) {
	r.typeMigrations[typeName] = append(r.typeMigrations[typeName], mig)
}

// LatestVersion returns the highest version number for a type. Unregistered
// types return 0.
func (r *Registry) LatestVersion(typeName string) int {
	return len(r.typeMigrations[typeName])
}

// Apply walks obj from obj.TypeVersion up to LatestVersion(obj.Type),
// invoking each migration in order. On success, obj.TypeVersion is set to
// the latest version. On failure, obj is left in a partially-migrated state
// (caller should discard).
func (r *Registry) Apply(obj *SavedObject) error {
	chain := r.typeMigrations[obj.Type]
	latest := len(chain)
	if obj.TypeVersion >= latest {
		return nil
	}
	for v := obj.TypeVersion; v < latest; v++ {
		if err := chain[v](obj); err != nil {
			return fmt.Errorf("%w: type=%s version=%d->%d: %v", ErrMigrationFailed, obj.Type, v, v+1, err)
		}
		obj.TypeVersion = v + 1
	}
	return nil
}
```

- [ ] **Step 4: Run the test to see it pass**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestRegistryApplyOnUnregisteredTypePassthrough -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/savedobj/migrations.go internal/savedobj/migrations_test.go
git commit -m "savedobj: add migration Registry with Apply/Register/LatestVersion

Unregistered types pass through unchanged. Future tasks add single-step,
multi-step, and error-propagation coverage."
```

### Task 5: Migration registry — single-step migration

**Files:**
- Modify: `internal/savedobj/migrations_test.go`

- [ ] **Step 1: Add single-step migration test**

Append to `internal/savedobj/migrations_test.go`:

```go
func TestRegistryApplySingleStepMigration(t *testing.T) {
	reg := NewRegistry()
	reg.Register("dashboard", func(obj *SavedObject) error {
		// v0→v1: rename "title" to "name"
		if title, ok := obj.Attributes["title"]; ok {
			obj.Attributes["name"] = title
			delete(obj.Attributes, "title")
		}
		return nil
	})

	obj := &SavedObject{
		Type:        "dashboard",
		TypeVersion: 0,
		Attributes:  map[string]interface{}{"title": "Sales"},
	}
	if err := reg.Apply(obj); err != nil {
		t.Fatalf("Apply returned unexpected error: %v", err)
	}
	if obj.TypeVersion != 1 {
		t.Errorf("expected TypeVersion=1, got %d", obj.TypeVersion)
	}
	if obj.Attributes["name"] != "Sales" {
		t.Errorf("expected name=Sales, got %v", obj.Attributes["name"])
	}
	if _, exists := obj.Attributes["title"]; exists {
		t.Error("expected old title key removed")
	}
}
```

- [ ] **Step 2: Run — expect PASS (implementation already exists)**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestRegistryApplySingleStepMigration -v`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add internal/savedobj/migrations_test.go
git commit -m "savedobj: test single-step migration path (dashboard v0→v1 field rename)"
```

### Task 6: Migration registry — multi-step migration + already-migrated passthrough

**Files:**
- Modify: `internal/savedobj/migrations_test.go`

- [ ] **Step 1: Add multi-step test and idempotence test**

Append to `internal/savedobj/migrations_test.go`:

```go
func TestRegistryApplyMultiStepMigration(t *testing.T) {
	reg := NewRegistry()
	// v0→v1: add field "created" = now-ish placeholder
	reg.Register("alert", func(obj *SavedObject) error {
		obj.Attributes["created"] = "v1"
		return nil
	})
	// v1→v2: rename "throttle" → "notifyWhen"
	reg.Register("alert", func(obj *SavedObject) error {
		if v, ok := obj.Attributes["throttle"]; ok {
			obj.Attributes["notifyWhen"] = v
			delete(obj.Attributes, "throttle")
		}
		return nil
	})
	// v2→v3: add "revision" = 0
	reg.Register("alert", func(obj *SavedObject) error {
		obj.Attributes["revision"] = float64(0)
		return nil
	})

	obj := &SavedObject{
		Type:        "alert",
		TypeVersion: 0,
		Attributes:  map[string]interface{}{"throttle": "1m"},
	}
	if err := reg.Apply(obj); err != nil {
		t.Fatalf("Apply returned unexpected error: %v", err)
	}
	if obj.TypeVersion != 3 {
		t.Errorf("expected TypeVersion=3, got %d", obj.TypeVersion)
	}
	if obj.Attributes["created"] != "v1" {
		t.Error("expected created=v1 (set in step 1)")
	}
	if obj.Attributes["notifyWhen"] != "1m" {
		t.Errorf("expected notifyWhen=1m, got %v", obj.Attributes["notifyWhen"])
	}
	if _, exists := obj.Attributes["throttle"]; exists {
		t.Error("expected throttle removed after step 2")
	}
	if obj.Attributes["revision"].(float64) != 0 {
		t.Error("expected revision=0 set in step 3")
	}
}

func TestRegistryApplyAlreadyMigratedPassthrough(t *testing.T) {
	reg := NewRegistry()
	called := 0
	reg.Register("dashboard", func(obj *SavedObject) error {
		called++
		return nil
	})

	// Object claims it is already at v1 — latest version.
	obj := &SavedObject{Type: "dashboard", TypeVersion: 1}
	if err := reg.Apply(obj); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if called != 0 {
		t.Errorf("expected migration to be skipped, got %d calls", called)
	}
}

func TestRegistryApplyMigrationErrorPropagates(t *testing.T) {
	reg := NewRegistry()
	reg.Register("case", func(obj *SavedObject) error {
		return errors.New("bad attribute")
	})

	obj := &SavedObject{Type: "case", TypeVersion: 0}
	err := reg.Apply(obj)
	if err == nil {
		t.Fatal("expected error, got nil")
	}
	if !errors.Is(err, ErrMigrationFailed) {
		t.Errorf("expected ErrMigrationFailed wrap, got %v", err)
	}
}
```

- [ ] **Step 2: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestRegistryApply -v`
Expected: all 4 tests PASS.

- [ ] **Step 3: Commit**

```bash
git add internal/savedobj/migrations_test.go
git commit -m "savedobj: cover multi-step migration, idempotence, and error propagation"
```

### Task 7: Wire registry into `Store.Get` and `Store.Find`

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

The Store needs a reference to a `*Registry`. We wire it through `NewStore` with a new optional constructor variant so existing callers in `cmd/gibana/main.go` etc. don't break.

- [ ] **Step 1: Write the failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestStoreGetAppliesMigrations(t *testing.T) {
	es := setupMockES()
	defer es.Close()

	reg := NewRegistry()
	reg.Register("dashboard", func(obj *SavedObject) error {
		if title, ok := obj.Attributes["title"]; ok {
			obj.Attributes["name"] = title
			delete(obj.Attributes, "title")
		}
		return nil
	})

	s := NewStoreWithRegistry(es.URL, es.Client(), "", "", reg)

	created, err := s.Create("default", &SavedObject{
		Type:        "dashboard",
		TypeVersion: 0,
		Attributes:  map[string]interface{}{"title": "Sales"},
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	got, err := s.Get("default", "dashboard", created.ID)
	if err != nil {
		t.Fatalf("get: %v", err)
	}
	if got.TypeVersion != 1 {
		t.Errorf("expected TypeVersion=1 after read, got %d", got.TypeVersion)
	}
	if got.Attributes["name"] != "Sales" {
		t.Errorf("expected name=Sales, got %v", got.Attributes["name"])
	}
}
```

- [ ] **Step 2: Run, expect failure (NewStoreWithRegistry undefined)**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestStoreGetAppliesMigrations -v`
Expected: compile error `undefined: NewStoreWithRegistry`.

- [ ] **Step 3: Add a `registry` field + constructor variant to `store.go`**

In `internal/savedobj/store.go`, modify the `Store` struct definition to add a `registry` field, keep `NewStore` backwards compatible, and add `NewStoreWithRegistry`. Replace the existing `Store` struct + `NewStore` block (lines 16–33 approximately) with:

```go
type Store struct {
	esURL      string
	client     *http.Client
	esUser     string
	esPass     string
	index      string
	indexReady bool
	registry   *Registry
}

// NewStore constructs a Store with an empty migration registry.
// Existing callers (cmd/gibana/main.go) keep working: they just see a
// no-op migration chain.
func NewStore(esURL string, client *http.Client, esUser, esPass string) *Store {
	return NewStoreWithRegistry(esURL, client, esUser, esPass, NewRegistry())
}

// NewStoreWithRegistry constructs a Store that runs the provided registry's
// migrations on every read. Use this in server wiring once per-type
// migrations are registered.
func NewStoreWithRegistry(esURL string, client *http.Client, esUser, esPass string, reg *Registry) *Store {
	if reg == nil {
		reg = NewRegistry()
	}
	return &Store{
		esURL:    esURL,
		client:   client,
		esUser:   esUser,
		esPass:   esPass,
		index:    ".kibana",
		registry: reg,
	}
}
```

- [ ] **Step 4: Wire migrations into `Store.Create`**

Still in `store.go`, locate `Store.Create` and add a migration-set step immediately before the `body := map[string]interface{}{` line. The block around line 65–75 becomes:

```go
	obj.UpdatedAt = time.Now().UTC()
	obj.Namespace = namespace

	// Bring to latest version before persisting. Apply is a no-op if the
	// object is already at latest.
	if err := s.registry.Apply(obj); err != nil {
		return nil, err
	}

	docID := s.docID(namespace, obj.Type, obj.ID)
	body := map[string]interface{}{
		"type":         obj.Type,
		"type_version": obj.TypeVersion,
		"namespace":    namespace,
		"attributes":   obj.Attributes,
		"references":   obj.References,
		"updated_at":   obj.UpdatedAt.Format(time.RFC3339),
	}
```

- [ ] **Step 5: Wire migrations into `Store.Get`**

Locate `Store.Get`. After the `obj := &SavedObject{…}` initialization + attribute unmarshal block, and just before `return obj, nil`, add:

```go
	if tv, ok := result.Source["type_version"].(float64); ok {
		obj.TypeVersion = int(tv)
	}

	if err := s.registry.Apply(obj); err != nil {
		return nil, err
	}
```

- [ ] **Step 6: Extend mock ES in `setupMockES` to preserve `type_version` in the PUT body round-trip**

This is already handled: the mock's `PUT /.kibana/_doc/<id>` decodes the body map and stores it verbatim, and `GET` returns it verbatim. Verify by re-reading `setupMockES` in `store_test.go`. No change required.

- [ ] **Step 7: Run the Task 7 test, expect PASS**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestStoreGetAppliesMigrations -v`
Expected: PASS.

- [ ] **Step 8: Run all savedobj tests, expect all green**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/... -v`
Expected: PASS (including existing tests — they use `NewStore` which wires an empty registry).

- [ ] **Step 9: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: wire migration registry into Store.Create/Get

NewStore keeps its existing signature and passes an empty registry so callers
do not need to change. NewStoreWithRegistry is the wiring-time constructor.
type_version is now persisted on create and applied on read."
```

### Task 8: Extend `Find` with UpdatedAt range and MinTypeVersion + return References

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write failing test for UpdatedAt range**

Append to `internal/savedobj/store_test.go`:

```go
func TestFindByUpdatedAtRange(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	// Seed three objects; the mock ES stores whatever we put.
	s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})
	s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "B"}})
	s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "C"}})

	// Run a query with an UpdatedAt lower bound. The mock should see
	// the range parameter in the request body and return all three
	// (the mock has no time-awareness, but the assertion is that Find
	// constructs the query correctly and the caller can inspect it via
	// a recorded-request sentinel; see Step 3 below).
	opts := FindOptions{
		Type:          "dashboard",
		UpdatedAtFrom: time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC),
	}
	resp, err := s.Find("default", opts)
	if err != nil {
		t.Fatalf("find: %v", err)
	}
	if len(resp.SavedObjects) == 0 {
		t.Fatal("expected at least one result")
	}
}
```

- [ ] **Step 2: Run, expect PASS or compile error**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestFindByUpdatedAtRange -v`
Expected: the test will likely PASS because the mock ES doesn't validate the query body. We need to capture the query body to assert the filter was produced. Skip ahead: update the mock ES in Step 3.

- [ ] **Step 3: Extend `setupMockES` to capture the last search body**

In `internal/savedobj/store_test.go`, modify `setupMockES` to expose the last decoded search body for assertions. Wrap the function:

```go
type mockES struct {
	*httptest.Server
	lastSearchBody map[string]interface{}
}

func setupMockES() *mockES {
	store := map[string]map[string]interface{}{}
	mock := &mockES{}

	mock.Server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPut && r.URL.Path == "/.kibana":
			w.WriteHeader(http.StatusOK)
			json.NewEncoder(w).Encode(map[string]interface{}{"acknowledged": true})

		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			store[id] = body
			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_version":      1,
				"_seq_no":       1,
				"_primary_term": 1,
				"result":        "created",
			})

		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			doc, ok := store[id]
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				json.NewEncoder(w).Encode(map[string]interface{}{"found": false})
				return
			}
			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_source":       doc,
				"found":         true,
				"_seq_no":       1,
				"_primary_term": 1,
			})

		case r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			if _, ok := store[id]; !ok {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			delete(store, id)
			json.NewEncoder(w).Encode(map[string]interface{}{"result": "deleted"})

		case r.Method == http.MethodPost && r.URL.Path == "/.kibana/_search":
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)
			mock.lastSearchBody = body
			// Return every stored doc.
			var hits []map[string]interface{}
			for id, doc := range store {
				hits = append(hits, map[string]interface{}{
					"_id":     id,
					"_source": doc,
				})
			}
			json.NewEncoder(w).Encode(map[string]interface{}{
				"hits": map[string]interface{}{
					"total": map[string]interface{}{"value": len(hits)},
					"hits":  hits,
				},
			})

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	return mock
}
```

Every existing test uses `setupMockES` and expects a `*httptest.Server`-like return value. Change every `es := setupMockES(); defer es.Close()` caller to work with `*mockES` — the embedded `*httptest.Server` provides `.URL`, `.Client()`, and `.Close()` via field promotion, so no other edits needed.

- [ ] **Step 4: Update `TestFindByUpdatedAtRange` to assert the range filter was emitted**

Replace the body of `TestFindByUpdatedAtRange` with:

```go
func TestFindByUpdatedAtRange(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})

	from := time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC)
	to := time.Date(2030, 1, 1, 0, 0, 0, 0, time.UTC)
	opts := FindOptions{
		Type:          "dashboard",
		UpdatedAtFrom: from,
		UpdatedAtTo:   to,
	}
	_, err := s.Find("default", opts)
	if err != nil {
		t.Fatalf("find: %v", err)
	}

	// Assert a range filter was built into the query body.
	query, ok := es.lastSearchBody["query"].(map[string]interface{})
	if !ok {
		t.Fatal("query missing from last search body")
	}
	boolq, ok := query["bool"].(map[string]interface{})
	if !ok {
		t.Fatal("bool missing")
	}
	filters, ok := boolq["filter"].([]interface{})
	if !ok {
		t.Fatal("filter missing")
	}
	foundRange := false
	for _, f := range filters {
		fm, _ := f.(map[string]interface{})
		if _, ok := fm["range"]; ok {
			foundRange = true
			break
		}
	}
	if !foundRange {
		t.Errorf("expected range filter in query, got %+v", filters)
	}
}
```

- [ ] **Step 5: Run — expect FAIL (range filter not yet emitted)**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestFindByUpdatedAtRange -v`
Expected: FAIL — no range filter produced.

- [ ] **Step 6: Extend `Find` to emit UpdatedAt range + MinTypeVersion + populate References**

In `store.go` `Store.Find`, locate the filter-building block. Replace it with:

```go
func (s *Store) Find(namespace string, opts FindOptions) (*FindResponse, error) {
	s.ensureReady()
	filters := []map[string]interface{}{
		{"term": map[string]interface{}{"namespace": namespace}},
	}

	types := opts.Types
	if len(types) == 0 && opts.Type != "" {
		types = []string{opts.Type}
	}
	if len(types) > 0 {
		filters = append(filters, map[string]interface{}{"terms": map[string]interface{}{"type": types}})
	}

	if !opts.UpdatedAtFrom.IsZero() || !opts.UpdatedAtTo.IsZero() {
		rng := map[string]interface{}{}
		if !opts.UpdatedAtFrom.IsZero() {
			rng["gte"] = opts.UpdatedAtFrom.Format(time.RFC3339)
		}
		if !opts.UpdatedAtTo.IsZero() {
			rng["lte"] = opts.UpdatedAtTo.Format(time.RFC3339)
		}
		filters = append(filters, map[string]interface{}{"range": map[string]interface{}{"updated_at": rng}})
	}

	if opts.MinTypeVersion > 0 {
		filters = append(filters, map[string]interface{}{
			"range": map[string]interface{}{
				"type_version": map[string]interface{}{"gte": opts.MinTypeVersion},
			},
		})
	}

	boolQuery := map[string]interface{}{"filter": filters}
	if opts.Search != "" {
		boolQuery["must"] = map[string]interface{}{
			"simple_query_string": map[string]interface{}{
				"query":  opts.Search,
				"fields": []string{"attributes.*"},
			},
		}
	}
	// ... rest of function unchanged through to the result loop
```

Also, in the result loop at the end of `Find`, replace the minimal `obj := SavedObject{ Type: … }` with a full decode that populates References and TypeVersion, then runs the migration registry. The updated tail of `Find` is:

```go
	for _, hit := range esResp.Hits.Hits {
		obj := SavedObject{
			Type: fmt.Sprintf("%v", hit.Source["type"]),
		}
		if attrs, ok := hit.Source["attributes"].(map[string]interface{}); ok {
			obj.Attributes = attrs
		}
		if refs, ok := hit.Source["references"].([]interface{}); ok {
			for _, r := range refs {
				rm, _ := r.(map[string]interface{})
				obj.References = append(obj.References, Reference{
					Type: fmt.Sprintf("%v", rm["type"]),
					ID:   fmt.Sprintf("%v", rm["id"]),
					Name: fmt.Sprintf("%v", rm["name"]),
				})
			}
		}
		if tv, ok := hit.Source["type_version"].(float64); ok {
			obj.TypeVersion = int(tv)
		}
		if ns, ok := hit.Source["namespace"].(string); ok {
			obj.Namespace = ns
		}
		if ts, ok := hit.Source["updated_at"].(string); ok {
			obj.UpdatedAt, _ = time.Parse(time.RFC3339, ts)
		}
		parts := splitDocID(hit.ID)
		obj.ID = parts.id

		if err := s.registry.Apply(&obj); err != nil {
			return nil, err
		}
		result.SavedObjects = append(result.SavedObjects, obj)
	}

	return result, nil
}
```

- [ ] **Step 7: Run the Task 8 tests**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestFindByUpdatedAtRange -v`
Expected: PASS.

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/... -v`
Expected: all previously-passing tests still green (the `Find` result loop change is additive).

- [ ] **Step 8: Add a MinTypeVersion filter test**

Append to `internal/savedobj/store_test.go`:

```go
func TestFindByMinTypeVersion(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	opts := FindOptions{Type: "dashboard", MinTypeVersion: 2}
	_, err := s.Find("default", opts)
	if err != nil {
		t.Fatalf("find: %v", err)
	}

	filters, _ := es.lastSearchBody["query"].(map[string]interface{})["bool"].(map[string]interface{})["filter"].([]interface{})
	foundTVRange := false
	for _, f := range filters {
		fm, _ := f.(map[string]interface{})
		rng, ok := fm["range"].(map[string]interface{})
		if !ok {
			continue
		}
		if _, ok := rng["type_version"]; ok {
			foundTVRange = true
			break
		}
	}
	if !foundTVRange {
		t.Errorf("expected type_version range filter, got %+v", filters)
	}
}
```

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestFindByMinTypeVersion -v`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: Find supports UpdatedAt range, MinTypeVersion, and returns References

Find now emits ES range filters on updated_at and type_version when requested,
and populates Reference slices on each returned SavedObject. Migration
registry is applied to each hit so callers always see objects at their
latest type version. Mock ES gains request recording for query-shape
assertions."
```

### Task 9: Optimistic concurrency — `if_seq_no` on `Update`

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write the failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestUpdateConflictOnStaleVersion(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	// The mock ES must be upgraded in Step 3 to honor if_seq_no.
	created, _ := s.Create("default", &SavedObject{
		Type:       "dashboard",
		Attributes: map[string]interface{}{"title": "v1"},
	})

	// First update bumps seq_no to 2.
	created.Attributes["title"] = "v2"
	_, err := s.Update("default", created)
	if err != nil {
		t.Fatalf("first update: %v", err)
	}

	// Simulate a stale caller: version unchanged from v1 state.
	stale := &SavedObject{
		ID:         created.ID,
		Type:       "dashboard",
		Version:    "1-1", // what Create returned originally
		Attributes: map[string]interface{}{"title": "v3"},
	}
	_, err = s.Update("default", stale)
	if !errors.Is(err, ErrConflict) {
		t.Errorf("expected ErrConflict, got %v", err)
	}
}
```

Note: also add `"errors"` to the `import` block at the top of the file if it is not already imported.

- [ ] **Step 2: Run, expect failure**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestUpdateConflictOnStaleVersion -v`
Expected: FAIL — currently `Update` does not send `if_seq_no` and the mock does not track revisions.

- [ ] **Step 3: Extend the mock ES to honor `if_seq_no` / `if_primary_term`**

In `store_test.go`, replace the PUT handler block in `setupMockES` with:

```go
		case r.Method == http.MethodPut && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			q := r.URL.Query()
			ifSeqNoStr := q.Get("if_seq_no")
			ifPrimaryTermStr := q.Get("if_primary_term")
			if ifSeqNoStr != "" && ifPrimaryTermStr != "" {
				wantSeq, _ := strconv.Atoi(ifSeqNoStr)
				wantTerm, _ := strconv.Atoi(ifPrimaryTermStr)
				existing, exists := store[id]
				if exists {
					gotSeq, _ := existing["_seq_no"].(int)
					gotTerm, _ := existing["_primary_term"].(int)
					if gotSeq != wantSeq || gotTerm != wantTerm {
						w.WriteHeader(http.StatusConflict)
						json.NewEncoder(w).Encode(map[string]interface{}{
							"error": map[string]interface{}{
								"type":   "version_conflict_engine_exception",
								"reason": "version conflict",
							},
							"status": 409,
						})
						return
					}
				}
			}
			var body map[string]interface{}
			json.NewDecoder(r.Body).Decode(&body)

			// Increment the mock's own per-id seq counter.
			seq := 1
			if existing, ok := store[id]; ok {
				if prev, ok := existing["_seq_no"].(int); ok {
					seq = prev + 1
				}
			}
			body["_seq_no"] = seq
			body["_primary_term"] = 1
			store[id] = body

			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_version":      seq,
				"_seq_no":       seq,
				"_primary_term": 1,
				"result":        "updated",
			})
```

Add `"strconv"` to the `store_test.go` imports if it is not already imported.

Also update the GET handler to return the tracked `_seq_no`/`_primary_term`:

```go
		case r.Method == http.MethodGet && strings.HasPrefix(r.URL.Path, "/.kibana/_doc/"):
			id := strings.TrimPrefix(r.URL.Path, "/.kibana/_doc/")
			doc, ok := store[id]
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				json.NewEncoder(w).Encode(map[string]interface{}{"found": false})
				return
			}
			seq, _ := doc["_seq_no"].(int)
			term, _ := doc["_primary_term"].(int)
			// Strip meta fields from _source so the round-trip stays clean.
			source := map[string]interface{}{}
			for k, v := range doc {
				if k != "_seq_no" && k != "_primary_term" {
					source[k] = v
				}
			}
			json.NewEncoder(w).Encode(map[string]interface{}{
				"_id":           id,
				"_source":       source,
				"found":         true,
				"_seq_no":       seq,
				"_primary_term": term,
			})
```

- [ ] **Step 4: Update `Store.Update` to send `if_seq_no` / `if_primary_term` and to map 409 → ErrConflict**

In `store.go`, replace `Store.Update` with:

```go
func (s *Store) Update(namespace string, obj *SavedObject) (*SavedObject, error) {
	obj.UpdatedAt = time.Now().UTC()

	if err := s.registry.Apply(obj); err != nil {
		return nil, err
	}

	docID := s.docID(namespace, obj.Type, obj.ID)

	body := map[string]interface{}{
		"type":         obj.Type,
		"type_version": obj.TypeVersion,
		"namespace":    namespace,
		"attributes":   obj.Attributes,
		"references":   obj.References,
		"updated_at":   obj.UpdatedAt.Format(time.RFC3339),
	}
	data, _ := json.Marshal(body)

	// Build URL with optional if_seq_no / if_primary_term guard.
	url := fmt.Sprintf("%s/%s/_doc/%s?refresh=wait_for", s.esURL, s.index, docID)
	if obj.Version != "" {
		seq, term, ok := parseVersion(obj.Version)
		if ok {
			url += fmt.Sprintf("&if_seq_no=%d&if_primary_term=%d", seq, term)
		}
	}

	req, _ := http.NewRequest(http.MethodPut, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusConflict {
		return nil, ErrConflict
	}
	if resp.StatusCode == http.StatusNotFound {
		return nil, ErrNotFound
	}
	if resp.StatusCode >= 400 {
		raw, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES returned %d: %s", resp.StatusCode, string(raw))
	}

	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)

	if seqNo, ok := result["_seq_no"]; ok {
		obj.Version = fmt.Sprintf("%v-%v", seqNo, result["_primary_term"])
	}

	return obj, nil
}

// parseVersion parses a "<seq_no>-<primary_term>" version string into its
// numeric components. Returns ok=false on malformed input so callers can
// fall back to unconditional Update.
func parseVersion(v string) (seq int, term int, ok bool) {
	parts := strings.SplitN(v, "-", 2)
	if len(parts) != 2 {
		return 0, 0, false
	}
	var err error
	seq, err = strconv.Atoi(parts[0])
	if err != nil {
		return 0, 0, false
	}
	term, err = strconv.Atoi(parts[1])
	if err != nil {
		return 0, 0, false
	}
	return seq, term, true
}
```

Add `"strconv"` to `store.go` imports if it is not already imported.

- [ ] **Step 5: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestUpdateConflictOnStaleVersion -v`
Expected: PASS.

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/... -v`
Expected: all green. If any earlier test fails because mock seq_no is now dynamic and the test was asserting a fixed value, update that test to read the actual `created.Version` instead of hard-coding.

- [ ] **Step 6: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: enforce optimistic concurrency on Update via if_seq_no

Update now parses SavedObject.Version into seq_no/primary_term and guards
the PUT with if_seq_no/if_primary_term. A 409 from ES maps to
ErrConflict. Mock ES in store_test tracks per-document revisions to
exercise the conflict path."
```

### Task 10: Bulk operations — `BulkCreate`

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestBulkCreate(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	ops := []BulkOperation{
		{Kind: "create", Object: SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "one"}}},
		{Kind: "create", Object: SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "two"}}},
		{Kind: "create", Object: SavedObject{Type: "alert", Attributes: map[string]interface{}{"name": "rule-a"}}},
	}
	result, err := s.BulkCreate("default", ops)
	if err != nil {
		t.Fatalf("bulk create: %v", err)
	}
	if len(result.Items) != 3 {
		t.Errorf("expected 3 items, got %d", len(result.Items))
	}
	for i, item := range result.Items {
		if !item.Success {
			t.Errorf("item %d: expected success, got error %+v", i, item.Error)
		}
		if item.Object.ID == "" {
			t.Errorf("item %d: expected ID assigned", i)
		}
	}
}
```

- [ ] **Step 2: Run, expect compile error**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestBulkCreate -v`
Expected: `undefined: Store.BulkCreate`.

- [ ] **Step 3: Extend mock ES to handle `/_bulk`**

In `store_test.go` `setupMockES`, add a new case branch before `default`:

```go
		case r.Method == http.MethodPost && r.URL.Path == "/.kibana/_bulk":
			// ES bulk API: alternating action/source lines in NDJSON.
			raw, _ := io.ReadAll(r.Body)
			lines := strings.Split(strings.TrimSpace(string(raw)), "\n")
			var items []map[string]interface{}
			for i := 0; i < len(lines); i += 2 {
				var action map[string]map[string]interface{}
				json.Unmarshal([]byte(lines[i]), &action)
				var source map[string]interface{}
				if i+1 < len(lines) {
					json.Unmarshal([]byte(lines[i+1]), &source)
				}
				for op, meta := range action {
					id, _ := meta["_id"].(string)
					switch op {
					case "index", "create":
						seq := 1
						if existing, ok := store[id]; ok {
							if prev, ok := existing["_seq_no"].(int); ok {
								seq = prev + 1
							}
						}
						source["_seq_no"] = seq
						source["_primary_term"] = 1
						store[id] = source
						items = append(items, map[string]interface{}{
							op: map[string]interface{}{
								"_id":           id,
								"status":        201,
								"_seq_no":       seq,
								"_primary_term": 1,
								"result":        "created",
							},
						})
					case "update":
						store[id] = source["doc"].(map[string]interface{})
						items = append(items, map[string]interface{}{
							"update": map[string]interface{}{"_id": id, "status": 200, "result": "updated"},
						})
					case "delete":
						delete(store, id)
						items = append(items, map[string]interface{}{
							"delete": map[string]interface{}{"_id": id, "status": 200, "result": "deleted"},
						})
					}
				}
			}
			json.NewEncoder(w).Encode(map[string]interface{}{"errors": false, "items": items})
```

Add `"io"` to `store_test.go` imports if not already there.

- [ ] **Step 4: Implement `Store.BulkCreate`**

Append to `internal/savedobj/store.go`:

```go
// BulkCreate inserts multiple SavedObjects in one ES _bulk request.
// Each input op must have Kind == "create". Ops with empty Object.ID
// get a new UUID. All objects pass through the migration registry
// before persistence.
func (s *Store) BulkCreate(namespace string, ops []BulkOperation) (*BulkResult, error) {
	s.ensureReady()

	var ndjson bytes.Buffer
	for i := range ops {
		obj := &ops[i].Object
		if obj.ID == "" {
			obj.ID = uuid.New().String()
		}
		obj.Namespace = namespace
		obj.UpdatedAt = time.Now().UTC()
		if err := s.registry.Apply(obj); err != nil {
			return nil, err
		}

		action := map[string]map[string]interface{}{
			"index": {"_id": s.docID(namespace, obj.Type, obj.ID)},
		}
		src := map[string]interface{}{
			"type":         obj.Type,
			"type_version": obj.TypeVersion,
			"namespace":    namespace,
			"attributes":   obj.Attributes,
			"references":   obj.References,
			"updated_at":   obj.UpdatedAt.Format(time.RFC3339),
		}
		actionJSON, _ := json.Marshal(action)
		srcJSON, _ := json.Marshal(src)
		ndjson.Write(actionJSON)
		ndjson.WriteByte('\n')
		ndjson.Write(srcJSON)
		ndjson.WriteByte('\n')
	}

	url := fmt.Sprintf("%s/%s/_bulk?refresh=wait_for", s.esURL, s.index)
	req, _ := http.NewRequest(http.MethodPost, url, &ndjson)
	req.Header.Set("Content-Type", "application/x-ndjson")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES bulk failed: %w", err)
	}
	defer resp.Body.Close()

	var esResp struct {
		Errors bool                     `json:"errors"`
		Items  []map[string]interface{} `json:"items"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&esResp); err != nil {
		return nil, fmt.Errorf("decode bulk response: %w", err)
	}

	result := &BulkResult{}
	for i, item := range esResp.Items {
		res := BulkItemResult{Kind: "create", Object: ops[i].Object, Success: true}
		for _, v := range item {
			meta, _ := v.(map[string]interface{})
			if status, ok := meta["status"].(float64); ok && int(status) >= 400 {
				res.Success = false
				res.Error = &BulkError{Status: int(status)}
			}
			if seq, ok := meta["_seq_no"].(float64); ok {
				pt, _ := meta["_primary_term"].(float64)
				res.Object.Version = fmt.Sprintf("%d-%d", int(seq), int(pt))
			}
		}
		result.Items = append(result.Items, res)
	}
	return result, nil
}
```

- [ ] **Step 5: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestBulkCreate -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: add BulkCreate via ES _bulk API

Ops are NDJSON-serialised, each object UUID-assigned if empty, passed
through the migration registry, and indexed in one round-trip. Mock ES
in store_test grows a _bulk handler supporting index/create/update/delete."
```

### Task 11: Bulk operations — `BulkUpdate` and `BulkDelete`

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write failing tests**

Append to `internal/savedobj/store_test.go`:

```go
func TestBulkUpdate(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	a, _ := s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})
	b, _ := s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "B"}})

	a.Attributes["title"] = "A-new"
	b.Attributes["title"] = "B-new"

	result, err := s.BulkUpdate("default", []BulkOperation{
		{Kind: "update", Object: *a},
		{Kind: "update", Object: *b},
	})
	if err != nil {
		t.Fatalf("bulk update: %v", err)
	}
	if len(result.Items) != 2 {
		t.Errorf("expected 2 items, got %d", len(result.Items))
	}
	for i, it := range result.Items {
		if !it.Success {
			t.Errorf("item %d: expected success, got %+v", i, it.Error)
		}
	}

	got, _ := s.Get("default", "dashboard", a.ID)
	if got.Attributes["title"] != "A-new" {
		t.Errorf("expected A-new, got %v", got.Attributes["title"])
	}
}

func TestBulkDelete(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	a, _ := s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})
	b, _ := s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "B"}})

	result, err := s.BulkDelete("default", []BulkOperation{
		{Kind: "delete", Object: SavedObject{Type: "dashboard", ID: a.ID}},
		{Kind: "delete", Object: SavedObject{Type: "dashboard", ID: b.ID}},
	})
	if err != nil {
		t.Fatalf("bulk delete: %v", err)
	}
	if len(result.Items) != 2 {
		t.Errorf("expected 2 items, got %d", len(result.Items))
	}
	for i, it := range result.Items {
		if !it.Success {
			t.Errorf("item %d: expected success, got %+v", i, it.Error)
		}
	}

	if _, err := s.Get("default", "dashboard", a.ID); err == nil {
		t.Error("expected a deleted after bulk delete")
	}
}
```

- [ ] **Step 2: Run, expect compile error**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run "TestBulkUpdate|TestBulkDelete" -v`
Expected: `undefined: Store.BulkUpdate` / `undefined: Store.BulkDelete`.

- [ ] **Step 3: Implement both methods**

Append to `internal/savedobj/store.go`:

```go
// BulkUpdate overwrites multiple SavedObjects. Each op.Object must carry an
// existing ID. Objects pass through the migration registry before persistence.
// The method does NOT enforce if_seq_no — use Update for optimistic
// concurrency on a per-object basis.
func (s *Store) BulkUpdate(namespace string, ops []BulkOperation) (*BulkResult, error) {
	s.ensureReady()

	var ndjson bytes.Buffer
	for i := range ops {
		obj := &ops[i].Object
		obj.Namespace = namespace
		obj.UpdatedAt = time.Now().UTC()
		if err := s.registry.Apply(obj); err != nil {
			return nil, err
		}

		action := map[string]map[string]interface{}{
			"index": {"_id": s.docID(namespace, obj.Type, obj.ID)},
		}
		src := map[string]interface{}{
			"type":         obj.Type,
			"type_version": obj.TypeVersion,
			"namespace":    namespace,
			"attributes":   obj.Attributes,
			"references":   obj.References,
			"updated_at":   obj.UpdatedAt.Format(time.RFC3339),
		}
		actionJSON, _ := json.Marshal(action)
		srcJSON, _ := json.Marshal(src)
		ndjson.Write(actionJSON)
		ndjson.WriteByte('\n')
		ndjson.Write(srcJSON)
		ndjson.WriteByte('\n')
	}

	return s.postBulk(ndjson, "update", ops)
}

// BulkDelete removes multiple SavedObjects by {namespace, type, id}.
// Only op.Object.Type and op.Object.ID are read.
func (s *Store) BulkDelete(namespace string, ops []BulkOperation) (*BulkResult, error) {
	s.ensureReady()

	var ndjson bytes.Buffer
	for _, op := range ops {
		action := map[string]map[string]interface{}{
			"delete": {"_id": s.docID(namespace, op.Object.Type, op.Object.ID)},
		}
		actionJSON, _ := json.Marshal(action)
		ndjson.Write(actionJSON)
		ndjson.WriteByte('\n')
	}

	return s.postBulk(ndjson, "delete", ops)
}

// postBulk sends the prepared NDJSON to ES _bulk and maps the response into
// a BulkResult. kind is the reported Kind on each item; ops is passed through
// so the caller's objects are echoed back in the result (already-migrated).
func (s *Store) postBulk(ndjson bytes.Buffer, kind string, ops []BulkOperation) (*BulkResult, error) {
	url := fmt.Sprintf("%s/%s/_bulk?refresh=wait_for", s.esURL, s.index)
	req, _ := http.NewRequest(http.MethodPost, url, &ndjson)
	req.Header.Set("Content-Type", "application/x-ndjson")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES bulk failed: %w", err)
	}
	defer resp.Body.Close()

	var esResp struct {
		Errors bool                     `json:"errors"`
		Items  []map[string]interface{} `json:"items"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&esResp); err != nil {
		return nil, fmt.Errorf("decode bulk response: %w", err)
	}

	result := &BulkResult{}
	for i, item := range esResp.Items {
		res := BulkItemResult{Kind: kind, Success: true}
		if i < len(ops) {
			res.Object = ops[i].Object
		}
		for _, v := range item {
			meta, _ := v.(map[string]interface{})
			if status, ok := meta["status"].(float64); ok && int(status) >= 400 {
				res.Success = false
				res.Error = &BulkError{Status: int(status)}
			}
			if seq, ok := meta["_seq_no"].(float64); ok {
				pt, _ := meta["_primary_term"].(float64)
				res.Object.Version = fmt.Sprintf("%d-%d", int(seq), int(pt))
			}
		}
		result.Items = append(result.Items, res)
	}
	return result, nil
}
```

Refactor `BulkCreate` to reuse `postBulk`:

```go
// Near the end of BulkCreate, replace the inline response decoding with:
	return s.postBulk(ndjson, "create", ops)
}
```

(Remove the duplicated decode block — the new `postBulk` handles it.)

- [ ] **Step 4: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run "TestBulk" -v`
Expected: all three (`TestBulkCreate`, `TestBulkUpdate`, `TestBulkDelete`) PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: add BulkUpdate and BulkDelete, extract common postBulk

BulkUpdate overwrites via ES index actions (no if_seq_no guard; use Update
for that). BulkDelete removes multiple docs in one round-trip. All three
bulk methods share postBulk for response parsing."
```

### Task 12: Bulk operations — `BulkGet` via `_mget`

**Files:**
- Modify: `internal/savedobj/store.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestBulkGet(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	a, _ := s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})
	b, _ := s.Create("default", &SavedObject{Type: "alert", Attributes: map[string]interface{}{"name": "rule"}})

	items := []BulkGetItem{
		{Type: "dashboard", ID: a.ID},
		{Type: "alert", ID: b.ID},
		{Type: "dashboard", ID: "does-not-exist"},
	}
	got, err := s.BulkGet("default", items)
	if err != nil {
		t.Fatalf("bulk get: %v", err)
	}
	if len(got) != 3 {
		t.Fatalf("expected 3 results, got %d", len(got))
	}
	if got[0] == nil || got[0].Attributes["title"] != "A" {
		t.Errorf("first item: expected title A, got %+v", got[0])
	}
	if got[1] == nil || got[1].Attributes["name"] != "rule" {
		t.Errorf("second item: expected name rule, got %+v", got[1])
	}
	if got[2] != nil {
		t.Errorf("third item: expected nil for missing, got %+v", got[2])
	}
}
```

- [ ] **Step 2: Run, expect failure**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestBulkGet -v`
Expected: `undefined: Store.BulkGet`.

- [ ] **Step 3: Extend mock ES to handle `/_mget`**

In `store_test.go` `setupMockES`, add:

```go
		case r.Method == http.MethodPost && r.URL.Path == "/.kibana/_mget":
			var body struct {
				Docs []struct {
					ID string `json:"_id"`
				} `json:"docs"`
			}
			json.NewDecoder(r.Body).Decode(&body)
			var docs []map[string]interface{}
			for _, d := range body.Docs {
				existing, exists := store[d.ID]
				if !exists {
					docs = append(docs, map[string]interface{}{
						"_id":   d.ID,
						"found": false,
					})
					continue
				}
				seq, _ := existing["_seq_no"].(int)
				term, _ := existing["_primary_term"].(int)
				source := map[string]interface{}{}
				for k, v := range existing {
					if k != "_seq_no" && k != "_primary_term" {
						source[k] = v
					}
				}
				docs = append(docs, map[string]interface{}{
					"_id":           d.ID,
					"_source":       source,
					"found":         true,
					"_seq_no":       seq,
					"_primary_term": term,
				})
			}
			json.NewEncoder(w).Encode(map[string]interface{}{"docs": docs})
```

- [ ] **Step 4: Implement `Store.BulkGet`**

Append to `internal/savedobj/store.go`:

```go
// BulkGet fetches multiple SavedObjects in one ES _mget round-trip.
// The returned slice has the same length as items; missing documents
// are represented as nil entries. All returned objects pass through the
// migration registry.
func (s *Store) BulkGet(namespace string, items []BulkGetItem) ([]*SavedObject, error) {
	s.ensureReady()

	docs := make([]map[string]interface{}, 0, len(items))
	for _, it := range items {
		docs = append(docs, map[string]interface{}{"_id": s.docID(namespace, it.Type, it.ID)})
	}
	body := map[string]interface{}{"docs": docs}
	data, _ := json.Marshal(body)

	url := fmt.Sprintf("%s/%s/_mget", s.esURL, s.index)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES mget failed: %w", err)
	}
	defer resp.Body.Close()

	var esResp struct {
		Docs []struct {
			ID          string                 `json:"_id"`
			Found       bool                   `json:"found"`
			Source      map[string]interface{} `json:"_source"`
			SeqNo       int                    `json:"_seq_no"`
			PrimaryTerm int                    `json:"_primary_term"`
		} `json:"docs"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&esResp); err != nil {
		return nil, fmt.Errorf("decode mget response: %w", err)
	}

	out := make([]*SavedObject, len(items))
	for i, d := range esResp.Docs {
		if !d.Found {
			out[i] = nil
			continue
		}
		obj := &SavedObject{
			ID:      items[i].ID,
			Type:    items[i].Type,
			Version: fmt.Sprintf("%d-%d", d.SeqNo, d.PrimaryTerm),
		}
		if attrs, ok := d.Source["attributes"].(map[string]interface{}); ok {
			obj.Attributes = attrs
		}
		if refs, ok := d.Source["references"].([]interface{}); ok {
			for _, r := range refs {
				rm, _ := r.(map[string]interface{})
				obj.References = append(obj.References, Reference{
					Type: fmt.Sprintf("%v", rm["type"]),
					ID:   fmt.Sprintf("%v", rm["id"]),
					Name: fmt.Sprintf("%v", rm["name"]),
				})
			}
		}
		if tv, ok := d.Source["type_version"].(float64); ok {
			obj.TypeVersion = int(tv)
		}
		if ns, ok := d.Source["namespace"].(string); ok {
			obj.Namespace = ns
		}
		if ts, ok := d.Source["updated_at"].(string); ok {
			obj.UpdatedAt, _ = time.Parse(time.RFC3339, ts)
		}
		if err := s.registry.Apply(obj); err != nil {
			return nil, err
		}
		out[i] = obj
	}
	return out, nil
}
```

- [ ] **Step 5: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestBulkGet -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add internal/savedobj/store.go internal/savedobj/store_test.go
git commit -m "savedobj: add BulkGet via ES _mget, nil entries for missing docs

Returned objects are migration-applied and carry Version strings. Missing
items map to nil in the result slice, preserving input order."
```

### Task 13: Reference-graph helpers

**Files:**
- Create: `internal/savedobj/references.go`
- Create: `internal/savedobj/references_test.go`

- [ ] **Step 1: Write the failing tests**

Create `internal/savedobj/references_test.go` with:

```go
// internal/savedobj/references_test.go
package savedobj

import (
	"testing"
)

func TestExtractReferences(t *testing.T) {
	obj := SavedObject{
		References: []Reference{
			{Type: "data-view", ID: "dv-1", Name: "ref_0"},
			{Type: "tag", ID: "t-1", Name: "ref_1"},
		},
	}
	got := ExtractReferences(obj)
	if len(got) != 2 {
		t.Fatalf("expected 2 refs, got %d", len(got))
	}
	if got[0].Type != "data-view" || got[0].ID != "dv-1" {
		t.Errorf("unexpected first ref: %+v", got[0])
	}
}

func TestFindReferencedBy(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	s.Create("default", &SavedObject{
		Type:       "dashboard",
		Attributes: map[string]interface{}{"title": "Uses-DV"},
		References: []Reference{{Type: "data-view", ID: "dv-1", Name: "ref_0"}},
	})
	s.Create("default", &SavedObject{
		Type:       "dashboard",
		Attributes: map[string]interface{}{"title": "No-refs"},
	})

	got, err := FindReferencedBy(s, "default", "data-view", "dv-1")
	if err != nil {
		t.Fatalf("find: %v", err)
	}
	if len(got) != 1 {
		t.Errorf("expected 1 referring object, got %d", len(got))
	}
	if len(got) == 1 && got[0].Attributes["title"] != "Uses-DV" {
		t.Errorf("expected Uses-DV, got %v", got[0].Attributes["title"])
	}
}

func TestDetectReferenceCycle(t *testing.T) {
	// a → b → c → a (cycle)
	graph := map[string][]string{
		"a": {"b"},
		"b": {"c"},
		"c": {"a"},
	}
	cycle := DetectReferenceCycle(graph)
	if len(cycle) == 0 {
		t.Fatal("expected a cycle")
	}
}

func TestDetectReferenceCycleNone(t *testing.T) {
	graph := map[string][]string{
		"a": {"b"},
		"b": {"c"},
		"c": {},
	}
	cycle := DetectReferenceCycle(graph)
	if len(cycle) != 0 {
		t.Errorf("expected no cycle, got %v", cycle)
	}
}
```

- [ ] **Step 2: Run, expect compile error**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run "TestExtract|TestFindReferencedBy|TestDetectReferenceCycle" -v`
Expected: `undefined: ExtractReferences / FindReferencedBy / DetectReferenceCycle`.

- [ ] **Step 3: Implement `references.go`**

Create `internal/savedobj/references.go` with:

```go
// internal/savedobj/references.go
package savedobj

// ExtractReferences returns a defensive copy of obj.References.
// Useful for callers that need to iterate references without mutating the
// parent object.
func ExtractReferences(obj SavedObject) []Reference {
	out := make([]Reference, len(obj.References))
	copy(out, obj.References)
	return out
}

// FindReferencedBy returns every SavedObject in the given namespace whose
// references slice contains a reference matching (refType, refID).
// The scan is done via Store.Find with a large PerPage.
//
// Limitation: runs a client-side filter because ES does not index the
// references sub-field for direct querying in the minimal P₀ mapping.
// V₂+ may optimize this with a nested mapping on references[].
func FindReferencedBy(s *Store, namespace, refType, refID string) ([]SavedObject, error) {
	resp, err := s.Find(namespace, FindOptions{PerPage: 10000})
	if err != nil {
		return nil, err
	}
	var out []SavedObject
	for _, obj := range resp.SavedObjects {
		for _, r := range obj.References {
			if r.Type == refType && r.ID == refID {
				out = append(out, obj)
				break
			}
		}
	}
	return out, nil
}

// DetectReferenceCycle runs DFS over a stringly-typed adjacency map and
// returns the first cycle it finds as an ordered slice of node keys.
// An empty return slice means no cycle.
//
// The intended usage is for callers to build a graph keyed by
// "<type>:<id>" strings from a set of SavedObjects and check for cycles
// before bulk-importing.
func DetectReferenceCycle(graph map[string][]string) []string {
	const (
		white = 0
		gray  = 1
		black = 2
	)
	color := make(map[string]int, len(graph))
	var path []string
	var cycle []string

	var dfs func(node string) bool
	dfs = func(node string) bool {
		color[node] = gray
		path = append(path, node)
		for _, next := range graph[node] {
			switch color[next] {
			case white:
				if dfs(next) {
					return true
				}
			case gray:
				// Found a cycle. Extract it from the current path.
				for i, p := range path {
					if p == next {
						cycle = append(cycle, path[i:]...)
						cycle = append(cycle, next)
						return true
					}
				}
				return true
			}
		}
		path = path[:len(path)-1]
		color[node] = black
		return false
	}

	for node := range graph {
		if color[node] == white {
			if dfs(node) {
				return cycle
			}
		}
	}
	return cycle
}
```

- [ ] **Step 4: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run "TestExtract|TestFindReferencedBy|TestDetectReferenceCycle" -v`
Expected: all four tests PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/savedobj/references.go internal/savedobj/references_test.go
git commit -m "savedobj: reference helpers (ExtractReferences, FindReferencedBy, DetectReferenceCycle)

FindReferencedBy currently does a client-side scan; V₂+ will optimize with
a nested ES mapping once Dashboard references actually matter at scale.
DetectReferenceCycle is a DFS coloring pass over a stringly-typed graph."
```

### Task 14: Propagate `ErrConflict` through `HandleUpdate` as HTTP 409

**Files:**
- Modify: `internal/savedobj/handlers.go`
- Modify: `internal/savedobj/store_test.go` (add handler-level test)

- [ ] **Step 1: Write failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestHandleUpdateReturns409OnConflict(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")

	// Seed and bump version.
	created, _ := s.Create("default", &SavedObject{
		Type:       "dashboard",
		Attributes: map[string]interface{}{"title": "v1"},
	})
	created.Attributes["title"] = "v2"
	s.Update("default", created)

	h := NewHandlers(s)

	// Stale update: use the initial version.
	stale := SavedObject{
		Attributes: map[string]interface{}{"title": "v3"},
		Version:    "1-1",
	}
	bodyBytes, _ := json.Marshal(stale)

	r := httptest.NewRequest(http.MethodPut, "/api/saved_objects/dashboard/"+created.ID, bytes.NewReader(bodyBytes))
	rctx := chi.NewRouteContext()
	rctx.URLParams.Add("type", "dashboard")
	rctx.URLParams.Add("id", created.ID)
	r = r.WithContext(context.WithValue(r.Context(), chi.RouteCtxKey, rctx))

	w := httptest.NewRecorder()
	h.HandleUpdate(w, r)

	if w.Result().StatusCode != http.StatusConflict {
		t.Errorf("expected 409, got %d", w.Result().StatusCode)
	}
}
```

Add imports to `store_test.go` if not already present: `"bytes"`, `"context"`, `"github.com/go-chi/chi/v5"`.

- [ ] **Step 2: Run, expect failure**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestHandleUpdateReturns409OnConflict -v`
Expected: FAIL (currently returns 500).

- [ ] **Step 3: Update `HandleUpdate` to map `ErrConflict` → 409**

In `internal/savedobj/handlers.go`, replace `HandleUpdate` with:

```go
func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objType := chi.URLParam(r, "type")
	id := chi.URLParam(r, "id")

	var obj SavedObject
	if err := json.NewDecoder(r.Body).Decode(&obj); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	obj.Type = objType
	obj.ID = id

	updated, err := h.store.Update(space, &obj)
	if err != nil {
		if errors.Is(err, ErrConflict) {
			srv.RespondError(w, http.StatusConflict, "version conflict")
			return
		}
		if errors.Is(err, ErrNotFound) {
			srv.RespondError(w, http.StatusNotFound, "not found")
			return
		}
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, updated)
}
```

Add `"errors"` to `handlers.go` imports.

- [ ] **Step 4: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestHandleUpdateReturns409OnConflict -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/savedobj/handlers.go internal/savedobj/store_test.go
git commit -m "savedobj: HandleUpdate returns 409 on ErrConflict, 404 on ErrNotFound"
```

### Task 15: `HandleFind` accepts the new query parameters

**Files:**
- Modify: `internal/savedobj/handlers.go`
- Modify: `internal/savedobj/store_test.go`

- [ ] **Step 1: Write failing test**

Append to `internal/savedobj/store_test.go`:

```go
func TestHandleFindParsesNewParams(t *testing.T) {
	es := setupMockES()
	defer es.Close()
	s := NewStore(es.URL, es.Client(), "", "")
	s.Create("default", &SavedObject{Type: "dashboard", Attributes: map[string]interface{}{"title": "A"}})

	h := NewHandlers(s)

	r := httptest.NewRequest(http.MethodGet,
		"/api/saved_objects/_find?type=dashboard&type=alert&updated_at_from=2020-01-01T00:00:00Z&min_type_version=2",
		nil)
	w := httptest.NewRecorder()
	h.HandleFind(w, r)

	if w.Result().StatusCode != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Result().StatusCode)
	}

	// Inspect the last recorded search body for the multi-type + range + min-version filters.
	filters := es.lastSearchBody["query"].(map[string]interface{})["bool"].(map[string]interface{})["filter"].([]interface{})

	foundTerms := false
	foundRange := false
	foundMinTV := false
	for _, f := range filters {
		fm := f.(map[string]interface{})
		if _, ok := fm["terms"]; ok {
			foundTerms = true
		}
		if rng, ok := fm["range"].(map[string]interface{}); ok {
			if _, ok := rng["updated_at"]; ok {
				foundRange = true
			}
			if _, ok := rng["type_version"]; ok {
				foundMinTV = true
			}
		}
	}
	if !foundTerms {
		t.Error("expected terms filter from ?type=dashboard&type=alert")
	}
	if !foundRange {
		t.Error("expected range filter on updated_at")
	}
	if !foundMinTV {
		t.Error("expected range filter on type_version")
	}
}
```

- [ ] **Step 2: Run, expect failure**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestHandleFindParsesNewParams -v`
Expected: FAIL (currently HandleFind only reads `type`/`search`/`page`/`per_page`).

- [ ] **Step 3: Replace `HandleFind`**

In `internal/savedobj/handlers.go`, replace `HandleFind` with:

```go
func (h *Handlers) HandleFind(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	q := r.URL.Query()

	opts := FindOptions{
		Search:    q.Get("search"),
		Page:      1,
		PerPage:   20,
		SortField: q.Get("sort_field"),
		SortOrder: q.Get("sort_order"),
	}

	if p := q.Get("page"); p != "" {
		opts.Page, _ = strconv.Atoi(p)
	}
	if pp := q.Get("per_page"); pp != "" {
		opts.PerPage, _ = strconv.Atoi(pp)
	}
	if mv := q.Get("min_type_version"); mv != "" {
		opts.MinTypeVersion, _ = strconv.Atoi(mv)
	}

	// Repeated ?type=a&type=b collapses into Types []string.
	if types := q["type"]; len(types) > 0 {
		if len(types) == 1 {
			opts.Type = types[0]
		} else {
			opts.Types = types
		}
	}

	if from := q.Get("updated_at_from"); from != "" {
		if t, err := time.Parse(time.RFC3339, from); err == nil {
			opts.UpdatedAtFrom = t
		}
	}
	if to := q.Get("updated_at_to"); to != "" {
		if t, err := time.Parse(time.RFC3339, to); err == nil {
			opts.UpdatedAtTo = t
		}
	}

	result, err := h.store.Find(space, opts)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, result)
}
```

Add `"time"` to `handlers.go` imports if not present.

- [ ] **Step 4: Run**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/ -run TestHandleFindParsesNewParams -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/savedobj/handlers.go internal/savedobj/store_test.go
git commit -m "savedobj: HandleFind accepts types[], updated_at_from/to, min_type_version"
```

### Task 16: Full regression pass + coverage check

**Files:**
- None (verification only)

- [ ] **Step 1: Run the full savedobj package tests**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./internal/savedobj/... -v -cover`
Expected: all tests PASS. Coverage ≥ 80 % (master spec §5.2 Layer 1 default threshold). If coverage is below 80 %, identify the uncovered branches via `go test -coverprofile=/tmp/cov.out ./internal/savedobj/... && go tool cover -func=/tmp/cov.out` and add targeted tests. Do not merge this block until coverage is ≥ 80 %.

- [ ] **Step 2: Run the entire project test suite to check no unrelated package broke**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go test ./...`
Expected: all PASS. If something under `internal/alerts` or `internal/uptime` fails because it consumed a now-changed savedobj surface, investigate: the change should be additive only. Fix the minimal consumer breakage; if the fix touches scheduler logic, STOP and defer to Block 2 — this plan is scoped to savedobj only.

- [ ] **Step 3: Run the frontend test suite too, for completeness**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && cd frontend && npm test -- --run`
Expected: no frontend test should be affected by Block 1. Confirm PASS.

- [ ] **Step 4: Run `go vet` and any configured linter**

Run: `cd /Users/ranwei/workspace/go_work/kibana_rewrite/gibana && go vet ./internal/savedobj/...`
Expected: no warnings.

- [ ] **Step 5: Final verification commit (if any fixes applied in Steps 1-4)**

```bash
git add -A
git commit -m "savedobj: final Block 1 regression pass — all tests green, coverage ≥80%"
```

If nothing changed in Steps 1–4, skip this commit.

### Task 17: Update the platform capability sheet

**Files:**
- Create or update: `docs/platform/capabilities.md`

Per master spec §5.4, `docs/platform/capabilities.md` is the live sheet that tracks what the platform currently supports. Block 1 is the first edit.

- [ ] **Step 1: Write the initial capabilities sheet**

Create `docs/platform/capabilities.md` with:

```markdown
# gibana Platform Capabilities

Live sheet tracking what the Tier 0 platform supports. Updated at the close of every milestone and every P₀ block.

Generated cumulatively: every row lists the milestone or block that introduced it.

## Saved Objects (`internal/savedobj`)

| Capability | Since | Notes |
|---|---|---|
| Typed saved object CRUD (Create/Get/Update/Delete) | pre-P₀ | Pre-existing gibana code |
| `.kibana` index auto-create with keyword mappings | pre-P₀ | See `Store.ensureIndex` |
| Namespaced doc IDs (`{space}:{type}:{id}` for non-default spaces) | pre-P₀ | See `Store.docID` |
| NDJSON import/export | pre-P₀ | See `serialization.go` |
| HTTP handlers for CRUD + import + export + find | pre-P₀ | See `handlers.go` |
| **Per-type migration chain** (`Registry` with `Register`/`Apply`) | **P₀ Block 1** | Each type declares a linked list of migrations; registry applies them on every read+write |
| **Optimistic concurrency via `if_seq_no`/`if_primary_term`** | P₀ Block 1 | `Update` returns `ErrConflict` on stale version; `HandleUpdate` maps to HTTP 409 |
| **Bulk operations** (`BulkCreate`, `BulkUpdate`, `BulkDelete`, `BulkGet`) | P₀ Block 1 | Via ES `_bulk` and `_mget`; no optimistic concurrency on bulk update |
| **Extended Find filters** (types[], updated_at range, min_type_version) | P₀ Block 1 | Exposed via `HandleFind` query parameters |
| **Reference helpers** (`ExtractReferences`, `FindReferencedBy`, `DetectReferenceCycle`) | P₀ Block 1 | `FindReferencedBy` currently uses client-side scan; optimize in V₂+ |

## Forbidden zones

These capabilities are explicitly NOT in the platform at this time. Adding any of them outside a declared P-milestone or its blocks is a spec violation (see master spec §2.5).

- Encrypted saved objects (Block 4)
- Task manager / event log / actions framework (Block 2)
- Unified search backend (Block 3)
- Features/Privileges (Block 3)
- Content management tagging and reverse-references (Block 4)
- Advanced Settings (Block 3)
- Any Tier 1–9 feature (V-milestones only)
- Any frontend service (Block 5)
```

- [ ] **Step 2: Commit**

```bash
mkdir -p docs/platform
git add docs/platform/capabilities.md
git commit -m "docs: initial platform capabilities sheet (P₀ Block 1 edition)"
```

---

## Self-review

### Spec coverage

| Master spec §2.2 row 1 requirement | Task that implements it |
|---|---|
| Migrations with `typeVersion` | Tasks 4–7 |
| References array | Tasks 1, 8 (populated on Find), 13 (helpers) |
| Bulk get/create/update/delete | Tasks 10–12 |
| Search with filters (type + namespace + updatedAt range) | Tasks 1, 8, 15 |
| Optimistic concurrency via if_seq_no | Task 9 |
| Preserve `{space}:{type}:{id}` doc ID format | Unchanged (verified still in `Store.docID`) |

### Placeholder scan

No "TBD", "TODO", "implement later", "fill in details", or "similar to Task N" markers. Every code step contains runnable code. Every run step contains an exact command and expected outcome. Every commit step contains an exact `git commit` message.

### Type consistency

- `Registry.Apply(obj *SavedObject) error` — used by Task 4 definition, Task 7 invocation, Task 8 Find path, Tasks 10–12 bulk paths, and the `references.go` tests. Consistent.
- `BulkOperation{Kind, Object}` / `BulkResult{Items}` / `BulkItemResult{Kind, Object, Error, Success}` / `BulkError{Type, Reason, Status}` — defined in Task 1, used consistently in Tasks 10, 11, 12.
- `FindOptions.Types []string` (new), `FindOptions.UpdatedAtFrom time.Time`, `FindOptions.MinTypeVersion int` — defined in Task 1, consumed in Task 8 (Find) and Task 15 (HandleFind).
- `ErrNotFound` / `ErrConflict` / `ErrMigrationFailed` — defined in Task 2, used in Tasks 9 (Update), 14 (HandleUpdate), and 6 (migration error test).
- `NewStoreWithRegistry(esURL, client, esUser, esPass, reg)` — defined in Task 7, used by `NewStore` internally; no external caller change.

No signature drift detected.

### Scope sanity

This plan covers **one** block of P₀. It produces 17 tasks. Executed sequentially, each task takes ~5–20 minutes of agent work and has an independent git commit. Parallel execution is possible across Tasks 4–6 (migrations) and Tasks 10–12 (bulk) but dependent on the Task 7 wire-up preceding Task 8.

Blocks 2–6 of P₀ will each get their own plan document, written from fresh context:

| Future plan | Content |
|---|---|
| `2026-04-13-p0-block2-tasks-eventlog-actions.md` | Task manager + event log + actions framework; alerts/uptime scheduler refactor |
| `2026-04-14-p0-block3-unifiedsearch-features-advsettings.md` | KQL parser, `internal/features`, advanced settings |
| `2026-04-15-p0-block4-encryptedobj-contentmgmt.md` | AES-GCM encrypted saved objects, tags, references query |
| `2026-04-16-p0-block5-frontend-services.md` | 8 new + 1 extended TypeScript services |
| `2026-04-17-p0-block6-existing-plugin-migration.md` | Migrate 16 plugins to new services |
| `2026-04-18-p0-verification.md` | Walkthrough script + Prometheus /metrics + 30-minute stability test |

(The date stems in those filenames are placeholders for "when the plan is written", not "when the work must happen". Each plan starts its own day.)

---

**End of Block 1 plan.**

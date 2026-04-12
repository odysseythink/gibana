# gibana → 100% Kibana 9.3.3 UX Parity — Roadmap Master Spec

- **Date**: 2026-04-11
- **Status**: Draft — pending user review
- **Type**: Roadmap master spec (not a feature design). This document defines the entire multi-milestone program. Each milestone gets its own child spec and implementation plan, each linking back here.
- **Authors**: Collaboratively derived in brainstorming session (user + Claude Code).

---

## 0. Scope Lock

Four decisions were pinned during brainstorming. They are load-bearing. Changing any of them requires a formal revision of this spec (see §5.10 Stop/pivot conditions).

| # | Axis | Locked choice | Meaning |
|---|---|---|---|
| **L1** | Coverage | **A — Literal 100% functional parity with Kibana 9.3.3** | Every user-visible capability that exists in Kibana 9.3.3 must exist in gibana. Partial-coverage options (core-apps-only, single-module) rejected. |
| **L2** | Compatibility tier | **C — UX-level parity only** | gibana has its own HTTP API and its own saved object schemas. NOT a drop-in replacement for a Kibana deployment: an existing `.kibana` index cannot be "taken over" without re-import. No commitment to preserve Kibana's plugin manifest, Features/Privileges framework, ESO migrations, or plugin DI shape. |
| **L3** | Backend depth | **2 — UI 100% + external components for heavy backends** | Any Kibana subsystem that contains a heavy backend control plane (Fleet Server, headless-chromium rendering, SIEM detection engine, LLM proxy, MVT tile service, Stack Monitoring collection agent, Canvas expression runtime edge cases) is allowed to depend on an **external component** declared as a first-class external dependency. gibana does not ship its own Fleet Server, headless Chromium fleet, detection engine, LLM runtime, or tile server. |
| **L4** | Execution cadence | **γ (hybrid) + v-β (AI-agent-driven, rolling milestones)** | Rolling-release milestone train. First milestone is a platform foundation upgrade (P₀) that adds no user-visible surface; subsequent milestones are vertical feature slices (V₁…V₁₅) that each ship a new end-to-end user journey. Exactly one additional platform milestone (P₁) is permitted between V₄ and V₅. AI agents are the primary production force, dispatched in parallel blocks per milestone plan. |

### 0.1 What this spec IS

- A frozen scope map of Kibana 9.3.3 broken into 18 milestones (17 coded — 2 P-milestones + 15 V-milestones — plus 1 v1.0 acceptance sprint).
- The authoritative list of what each milestone ships and what it explicitly does not ship.
- The cross-cutting rules (external deps, testing, security, i18n, versioning, agent orchestration) that every milestone must follow.
- The assumptions and risks that may invalidate the roadmap.

### 0.2 What this spec IS NOT

- An implementation plan. Each milestone gets its own child spec → child plan under `docs/superpowers/specs/` and `docs/superpowers/plans/`.
- A time estimate. The plan is delivery-ordered, not schedule-ordered. Milestones ship when they pass the four-layer test gate (§5.2), not on a date.
- A commitment to Kibana storage/API compatibility. That door was closed by L2.
- A commitment to track Kibana > 9.3.3. The baseline is frozen at 9.3.3 and a specific upstream git commit (§6.1 A3).

### 0.3 Glossary (terms used throughout)

| Term | Meaning |
|---|---|
| **P-milestone** | Platform milestone. Adds Tier 0 capability. Ships no new user surface. |
| **V-milestone** | Vertical milestone. Ships a user-visible feature slice aligned to one or more Kibana 9.3.3 plugins. |
| **Tier 0–9** | The nine layers of Kibana capability (core platform → core analytics → data mgmt → stack mgmt → alerting → observability → security → ML/AI → enterprise → misc). See §1.2 for list. |
| **extdep** | External dependency. A service gibana talks to but does not run itself (Fleet Server, Gotenberg, EMS, metricbeat, LLM, etc.). Managed via `internal/extdeps`. |
| **Walkthrough script** | A step-by-step end-to-end user journey, ported from Kibana 9.3.3, used as the ground-truth "this milestone is aligned" test. |
| **Known Gap** | A deliberate or discovered case where gibana does not match Kibana 9.3.3. Tracked in a growing log; monotonic growth triggers §5.10 stop condition. |
| **Window of non-regression** | Existing gibana features behave byte-equivalent before and after a migration (required across P₀ refactors). |
| **Narrow back-fill** | A V-milestone is allowed to add a *narrow strip* of Tier 0 capability that serves only itself. Wide additions are forbidden (that's what P-milestones are for). |

---

## 1. Architectural Constraints

### 1.1 Two milestone types

Two classes of milestone exist. They have different acceptance criteria, different pacing, and different agent-dispatch patterns. Mixing them is forbidden.

- **P-milestone (Platform).** Adds or deepens Tier 0 capability. Acceptance criterion: *"the platform gains capability X, and all existing gibana features run on top of X without regression."* No new user surface. Only two P-milestones are allowed on the entire roadmap: **P₀ (v0.1)** and **P₁ (v0.6)**.
- **V-milestone (Vertical).** Ships a user-visible slice aligned to Kibana 9.3.3. Acceptance criterion: *"this user journey works end-to-end in gibana and matches the aligned Kibana 9.3.3 screens."* Allowed a narrow back-fill of Tier 0, but only for what the V-milestone itself needs.

**Discipline rule**: In a V-milestone, Tier 0 additions outside the narrow back-fill are forbidden. Agents must not "while I'm here, also improve the task manager" — that kind of change must wait for P₁ or be deferred.

### 1.2 Kibana 9.3.3 capability tiers (the scope universe)

These nine tiers enumerate every Kibana 9.3.3 plugin directory that must reach parity. They are not shipping order; they are a *scope map*. The actual shipping order is defined in §1.3.

- **Tier 0 — Core Platform.** Saved Objects, Features/Privileges, Licensing, Task Manager, Encrypted Saved Objects, Event Log, Actions/Connectors framework, Rule Registry, Security (auth + roles + API keys), Spaces, Data plugin, Data Views, Unified Search, Unified Doc Viewer, Embeddable, Expressions, UI Actions, Content Management, Management framework, i18n, Telemetry/Usage Collection.
- **Tier 1 — Core Analytics.** Discover, Dashboard, Visualize (classic — *explicit drop, see §7*), Lens, ES|QL editor + runtime, Saved Search, Controls, Charts / Chart Expressions, Maps.
- **Tier 2 — Dev & Data Management.** Dev Tools / Console, Searchprofiler, Painless Lab, Grokdebugger, Index Management, ILM, Index Templates, Data View Management, Ingest Pipelines, Snapshot/Restore, Rollups, Transforms, CCR, Remote Clusters, Runtime Fields, Upgrade Assistant.
- **Tier 3 — Stack Management.** Users/Roles/API Keys, Advanced Settings, Reporting, Watcher, Saved Objects Management, Tags, License Management, Logstash Pipelines.
- **Tier 4 — Alerting / Cases / Connectors.** Alerting framework, Triggers Actions UI, Stack Alerts, Cases, Connectors (all types), Maintenance Windows, Notifications.
- **Tier 5 — Observability.** Logs, Logs Shared, Metrics/Infrastructure, APM, Uptime/Synthetics, SLOs, Streams, Dataset/Data Quality, Observability AI Assistant.
- **Tier 6 — Security Solution.** Security app (detections, timelines, endpoint), Osquery, Threat intel.
- **Tier 7 — ML / AI.** Machine Learning (AD/DFA/Trained Models), AIOps, Inference, Observability AI Assistant, Agent Builder / Onechat, Automatic Import.
- **Tier 8 — Enterprise.** Fleet, Content/Data Connectors, Canvas, Graph, Monitoring (Stack Monitoring), Workflows, Reporting, Sample Data.
- **Tier 9 — Misc.** Home, Newsfeed, Custom Branding, Intercepts, No Data Page, etc.

### 1.3 Milestone train layout

```
v0.1   [P₀]  Platform foundation (Tier 0 minimal) ................... no user surface
v0.2   [V₁]  Discover + ES|QL ......................................... Tier 1
v0.3   [V₂]  Dashboard + Embeddable basics + Lens minimal ............. Tier 0→1
v0.4   [V₃]  Alerts + Connectors + Cases ............................. Tier 4
v0.5   [V₄]  Index / Data management omnibus ......................... Tier 2 + 3 (partial)
v0.6   [P₁]  Platform second upgrade (mandatory gate before Tier 5+) . no user surface
v0.7   [V₅]  Observability (Logs / Metrics / Uptime / SLOs) .......... Tier 5 (ex. APM, ex. Obs AI)
v0.8   [V₆]  Security Solution ....................................... Tier 6 (detections + timelines + endpoint UI)
v0.9   [V₇]  Fleet UI ................................................ Tier 8 (Fleet subset)
v0.10  [V₈]  ML UI ................................................... Tier 7 (ex. Obs AI)
v0.11  [V₉]  APM ..................................................... Tier 5 (APM subset)
v0.12  [V₁₀] Lens full + ES|QL viz + remaining vis_types ............. Tier 1 completion
v0.13  [V₁₁] Canvas .................................................. Tier 8
v0.14  [V₁₂] Maps .................................................... Tier 1 (Maps completion)
v0.15  [V₁₃] Stack Monitoring ........................................ Tier 8
v0.16  [V₁₄] Graph + Workflows + Observability AI Assistant +
              Agent Builder / Onechat ................................ Tier 7 + 8 bundled
v0.17  [V₁₅] Long tail + Reporting + remaining Stack Mgmt ............ Tier 2/3/9 completion
v1.0         Alignment acceptance sprint (not a new milestone) ....... see §4.12
```

### 1.4 Why exactly two P-milestones

- **P₀ must exist** — otherwise V₁–V₄ each carve a hole in Tier 0 and the roadmap degenerates into pure vertical-slice (strategy β), which carries unbounded Tier 0 rework cost.
- **P₁ must exist** — because V₅–V₉ collectively expose shortcomings of P₀ (expression runtime performance, ui-actions cross-plugin triggers, task manager concurrency, `extdeps` framework, object-level ACL). Bundling that work into one P₁ is cheaper than scattering it across five V-milestones.
- **P₂ must NOT exist.** After P₁, no V-milestone is permitted to alter Tier 0 outside its own narrow back-fill. If V₁₀+ needs a third platform pass, the roadmap has failed (see §5.10 stop condition #1).

### 1.5 Per-milestone engineering conventions

Every milestone (both P- and V-) must satisfy these five conditions to be *startable*:

1. **Child spec** exists at `docs/superpowers/specs/YYYY-MM-DD-<milestone-id>-<name>-design.md`, derived from this master spec via its own brainstorming cycle (§5.4).
2. **Alignment reference** — explicit list of Kibana 9.3.3 plugin directories (to plugin-folder granularity) that the milestone aligns to. This list is the ground truth for the milestone's walkthrough scripts.
3. **Explicit-not-doing list** — every reasonable extension the agent might be tempted to do but must not. The list is *longer* than the positive list in most milestones. This is the primary anti-scope-creep device.
4. **Platform capability contract** — which P₀/P₁ Tier 0 capabilities are pre-required, and (for V-milestones only) what narrow back-fill this milestone is authorized to add.
5. **Alignment verification method** — walkthrough scripts (§5.2 Layer 3) with ported Kibana 9.3.3 steps. Automated tests alone are not sufficient to claim UX parity.

---

## 2. P₀ — v0.1 Platform Foundation (the first milestone)

### 2.1 Goal and anti-goal

**Goal (one sentence).** Upgrade gibana's 14 backend packages and 16 frontend plugins onto a minimal platform capable of supporting V₁–V₄ without each of those V-milestones having to patch Tier 0.

**User-visible effect of P₀.** Three things only: more stability, clearer permission boundaries, more structured saved objects. No new screens. No visual changes outside routine EUI behavior.

**Anti-goal.** Any new user-visible surface. Any Tier 1–9 feature. Any Canvas/Lens/Fleet-specific platform capability. Any full-bundle i18n translation. Any Reporting infrastructure.

### 2.2 New backend packages (Go)

Each new package under `internal/` with explicit, narrow responsibility. The "used by" column lists the downstream V-milestones — a package without ≥1 listed V is not authorized for P₀.

| New package | Responsibility | Used by |
|---|---|---|
| `internal/savedobj` (upgrade of existing) | Add **type migrations** (per-type `typeVersion` with linked upgrade chain), **references array** (cross-object references preserved in serialization), **bulk get/create/update/delete**, **search with filters** (type + namespace + `updatedAt` range), **optimistic concurrency via if_seq_no**. Preserve current `{space}:{type}:{id}` doc-ID format. | All V |
| `internal/encryptedobj` | AES-GCM field-level encryption using a key derived from `security.encryptionKey` via a dedicated branch. Type-registration API declares which fields are encrypted. NOT implementing Kibana's multi-version ESO migration chain — we do not decrypt legacy versions. | V₃ |
| `internal/tasks` | Generic task manager. Existing `alerts.Scheduler` and `uptime.Scheduler` are deleted and rewritten as consumers. Supports: persistent task records in `.gibana-tasks`, worker pool, claim timeout, retry with backoff, cron-scheduled and one-shot tasks. Lifecycle remains owned by `Server.Start/Shutdown`. | V₃, V₅, all later |
| `internal/eventlog` | Records rule executions, connector sends, failures to `.gibana-event-log-*` (daily rollover). Query API for Alerts UI history. | V₃ |
| `internal/actions` | Connector framework: `Connector` interface, built-in reference implementations for **Webhook**, **Email (SMTP)**, **Slack**. Connector config stored as encrypted saved object. Execution dispatched via `tasks`. Results written to `eventlog`. **No HTTP endpoints exposed in P₀** — framework only, V₃ wires the HTTP surface. | V₃ |
| `internal/features` | Capability/role model. Each application registers its UI capabilities (`discover.read`, `dashboard.write`, …). Session carries user's capability set. New middleware `features.RequireCapability` layered above `spaces.Middleware`. RBAC depth = **role → capability-set** mapping. **No object-level ACL in P₀** — object-level ACL is a P₁ scope item. |  All V |
| `internal/unifiedsearch` | Shared query-construction layer for Discover + Dashboard + Alerts: KQL parser (MVP supports `field:value`, `AND/OR/NOT`, `range`, `exists`), absolute time-range resolution, data-view → index-pattern resolution, query DSL generation. Query logic currently mixed into `proxy` is moved here. | V₁, V₂, V₃ |
| `internal/contentmgmt` | Tags, favorites, sharing metadata, reverse-reference queries ("what objects reference X"). Built on `savedobj` cross-type queries. | V₂, V₃ |
| `internal/advsettings` | Global settings + per-space overrides, stored via `savedobj` (`config` type). Handler at `/api/kibana/settings`. | All V |

**Refactorings (not additions)** done in P₀:

- `internal/alerts.Scheduler` and `internal/uptime.Scheduler` are **deleted**. Their responsibilities become: rule itself as a `savedobj` → scheduling as a `tasks` registration → results as `eventlog` entries → action dispatch via `actions`. This is P₀'s largest internal reorganization and the litmus test for "the new platform can carry the old features."
- `internal/proxy` query code paths are moved into `unifiedsearch`. `proxy` degenerates to pure ES REST passthrough.

### 2.3 New frontend services (TypeScript)

Added under `frontend/src/services/`. Style follows the existing `services/http` singleton pattern.

| New service | Responsibility | Used by |
|---|---|---|
| `services/savedObjects` | Generic CRUD client (type + id parameterized), reference resolution, bulk ops, `@tanstack/react-query` hooks. Replaces ad-hoc fetches in each plugin. | All V |
| `services/unifiedSearch` | Shared `<SearchBar>` component, KQL input, time picker (wraps EUI `<EuiSuperDatePicker>`), global query state via React Context. **Must be finalized in P₀** — otherwise Discover/Dashboard/Alerts will diverge on search UX. | V₁, V₂, V₃ |
| `services/dataViews` | Data view list/get/create wrappers, runtime field and field-format metadata access. | All V |
| `services/embeddable` | Minimal embeddable framework: `EmbeddableFactory` registry, `<EmbeddablePanel>` React component, I/O contract (input/output/state). **P₀ must only support embedding a saved visualization into a dashboard panel.** No drilldowns, no `enhanced`, no panel actions beyond default. | V₂ |
| `services/expressions` | Minimal expression pipeline: function registry, synchronous `run(expression, context)`. **P₀ must only support the 4 aggregation types listed in §2.8**, chosen to cover the 4 V₂ Lens charts. No async streaming, no sub-expressions, no custom function registration from Go side. | V₂ |
| `services/uiActions` | Minimal trigger/action registry with **exactly two triggers**: `contextMenu`, `rowClick`. Actions are function callbacks. Cross-plugin triggering deferred to P₁. | V₂, V₃ |
| `services/contentManagement` | Tags, reference-graph queries, "recently viewed" list. | V₂, V₃ |
| `services/notifications` (existing, extend) | Unified toast/error-banner/confirm-modal API. All existing ad-hoc implementations across plugins are replaced. | All V |
| `services/i18n` | **API only.** `i18n.translate('key', { defaultMessage: '…' })`. Only one `en` bundle. No actual translation. But from P₀ onward, all new code **must** route strings through this API. Existing strings are not required to be migrated in P₀. | All V |

### 2.4 Migration of existing 16 frontend plugins (non-breaking)

1. All plugin data access **must** go through `services/savedObjects` (no more direct `fetch`).
2. All plugins with a search bar (Discover, Dashboard, Alerts list, Logs) **must** adopt `services/unifiedSearch`, removing their own search-bar code.
3. All toasts **must** route via `services/notifications`.
4. Existing plugins are **not** required to consume `services/embeddable` / `services/expressions` in P₀. These services are defined in P₀ and first consumed in V₂.
5. Existing plugins are **not** required to migrate hard-coded strings to `services/i18n` in P₀. Only **new** code must comply.

Each plugin's migration is a checklist item in the P₀ child spec.

### 2.5 Explicit P₀ exclusions

- ❌ Any new user-visible screen.
- ❌ Embeddable drilldowns, panel actions beyond default, `enhanced` variant.
- ❌ Expression sub-expressions, async streaming, custom function registration.
- ❌ Full-bundle i18n translation.
- ❌ Kibana-style Features/Privileges object-level authorization (P₁).
- ❌ Reporting / screenshot / PDF infrastructure (V₁₅ long tail).
- ❌ Workflows / Actions Enhanced / Maintenance Windows (V₃+).
- ❌ Rewriting EUI components or custom visual theme. `@elastic/eui` stays as-is.
- ❌ Changing gibana's chi router outer shape. Routes stay centralized in `internal/server/router.go`; new packages mount into it.

### 2.6 Acceptance criteria

1. All existing gibana unit + integration tests are green, including **byte-equivalent scheduler-tick behavior** between pre-P₀ and post-P₀ alerts refactor (required proof that the rewrite did not regress).
2. At least **one end-to-end walkthrough script** on a real Elasticsearch cluster: log in → create data view → run a Discover query → open an existing dashboard → create an alert rule → alert fires → webhook sent → event log queryable. This script becomes the first seed of the regression corpus.
3. `internal/features` metadata is registered by all existing plugins. At least one restricted-user test (a role without `dashboard.write` → the corresponding button is hidden in the UI and the corresponding API returns 403).
4. A **platform API reference** document at `docs/platform/capabilities.md`, targeted at the agents who will write V-milestones: per-service contracts, forbidden extensions, contract-evolution policy. Committed to the repo.
5. A binary produced by `make build` runs stably for 30 minutes in dev mode against real ES with no crashes, no memory leaks, no goroutine leaks.

### 2.7 P₀-specific risks

1. **Wrong choice of 4 expression aggregations.** If the P₀ minimal expression set doesn't cover what V₂ Lens needs, V₂ cannot ship its 4 charts. *Mitigation*: §2.8 fixes the 4 aggregations in writing.
2. **Alerts scheduler equivalence.** "byte-level tick equivalence" before/after refactor may hit edge cases not covered by existing tests. *Mitigation*: raise scheduler test coverage to ≥95 % before touching refactored code.
3. **Features/Privileges scope miscalibration.** Role → capability mapping may turn out insufficient (object-level ACL needed at V₃). *Mitigation*: P₀ spec flags "discovering object-level need = mandatory P₁ scope." V₃ does not attempt object-level ACL; it waits for P₁ if it needs it.
4. **P₀ volume.** 9 backend packages touched (1 upgrade of `savedobj` + 8 new) + 9 frontend services touched (1 extension of `services/notifications` + 8 new) + migration of 16 existing plugins is a large single change even for AI agents. *Mitigation*: the P₀ child plan splits into 4–6 parallel blocks: (savedobj + migrations), (tasks + eventlog + actions), (unifiedsearch + features + advsettings), (encryptedobj + contentmgmt), (frontend services), (existing-plugin adaptation). Each block is independently reviewable.
5. **Regression introduced by the refactor.** Existing gibana functionality is in use. *Mitigation*: `superpowers:verification-before-completion` + mandatory walkthrough script.

### 2.8 Fixed choices in P₀ (no further negotiation)

- **The 4 aggregation types** supported by `services/expressions` in P₀ are: `metric` (avg/sum/min/max/count), `terms`, `date_histogram`, `filters`. No others in P₀.
- **`services/embeddable` supports exactly one embed case**: saved visualization inside a dashboard panel. No other embed case is authorized in P₀.
- **`services/uiActions` supports exactly two triggers**: `contextMenu`, `rowClick`.
- **`services/i18n` ships exactly one locale bundle**: `en`. Locale decision for P₁ onward is in §5.6.

---

## 3. Vertical Slice Catalog — v0.2–v0.6 (V₁–V₄ + P₁)

Per-milestone template used throughout §3 and §4:

> **Aligns to** (Kibana plugin dirs) · **Tier 0 pre-required** (from P₀/P₁) · **Narrow back-fill allowed** (Tier 0 additions this milestone is authorized to make) · **External dependencies** · **Scope positive list** · **Scope negative list** (explicit drops) · **Acceptance gate**

### 3.1 v0.2 · V₁ — Discover + ES|QL

**Aligns to**: `src/platform/plugins/shared/discover`, `saved_search`, `unified_search`, `unified_doc_viewer`, `esql`, `esql_datagrid`, `data` (query/time/session subset).

**Tier 0 pre-required** (P₀): `unifiedsearch`, `savedobj` (migrations + references), `contentmgmt`, `features`, frontend `services/{savedObjects,unifiedSearch,dataViews,contentManagement}`.

**Narrow back-fill allowed**:
- `savedobj` registers the `saved_search` type and its migrations.
- `unifiedsearch` extends KQL support: `phrase`, `nested`, `wildcard`.
- Frontend `services/unifiedSearch` adds ES|QL syntax highlighting + autocomplete (passthrough to ES `/_query`). This is V₁'s largest back-fill; naming it in writing prevents agent improvisation.
- **Forbidden**: touching `services/embeddable` or `services/expressions` — those belong to V₂.

**External dependencies**: none.

**Scope positive list**:
- Discover main page: left-side data view selector, field list with filter + drag-in, document table, histogram, time-range control.
- Save as saved search with name, tags, reference tracking.
- KQL input (grammar matches P₀ + V₁ back-fill).
- ES|QL mode toggle: runs `FROM idx | WHERE … | STATS …` queries; results rendered via `esql_datagrid`.
- Unified doc viewer: JSON view, table view, related documents panel, field filtering.
- Saved search list management (full Saved Objects Management is V₄).
- Query history + recently viewed data views.
- Surrounding documents (context view).
- CSV export: streamed from gibana backend — **not** Reporting. Reporting proper is V₁₅.

**Scope negative list**:
- ❌ ML-weighted field suggestions (V₈).
- ❌ Bidirectional selection sync with Dashboard (V₂).
- ❌ Lens "Explore in Discover" reverse deep link (V₂).
- ❌ APM-specific `discover_shared` extensions (V₉).
- ❌ Log pattern analysis (V₅).
- ❌ ES|QL visualization beyond tabular results + histogram (V₁₀).

**Acceptance gate**: a full Kibana-9.3.3-ported Discover walkthrough script passes, ES|QL sample queries all green, pre-existing KQL tests all green.

### 3.2 v0.3 · V₂ — Dashboard + Embeddable basics + Lens minimal

**Aligns to**: `src/platform/plugins/shared/{dashboard, embeddable, expressions (minimal), controls, presentation_util, visualizations (skeleton), chart_expressions, charts}`, `x-pack/platform/plugins/shared/lens` (minimal subset only).

**Tier 0 pre-required** (P₀): `services/{embeddable, expressions, uiActions}` minimal versions.

**Narrow back-fill allowed**:
- `savedobj` registers `dashboard`, `visualization`, `lens` types + migrations.
- `services/embeddable` extends with panel toolbar + drag-resize (P₀ only delivers the "embed an existing viz" container; V₂ must add user layout control).
- `services/uiActions` adds an `editPanel` trigger (enter Lens editor by clicking the panel edit button). **No drilldowns.**
- `services/expressions` registers the concrete function implementations for the 4 aggregation types (the registry itself existed in P₀).

**External dependencies**: none.

**Scope positive list**:
- Dashboard: grid layout, panel add/remove/move/resize, global time range, global KQL filter, save/load, tags, references.
- Controls (filter panel): **options list control**, **range slider control**. Other control types deferred.
- Lens **minimal**: 4 chart types (**metric**, **bar**, **line**, **data table**), backed by the 4 P₀ aggregations. Field drag-to-slot (dimension/breakdown/metric), data view switching, basic color.
- Presentation (slideshow mode): full-screen view-only, auto-refresh, URL deep link.
- Dashboard → Lens → Discover "Inspect / Explore in Discover" deep links.
- Dashboard import/export as NDJSON (format is gibana's own — Kibana interop **not** promised).

**Scope negative list**:
- ❌ All other Lens chart types (heatmap, treemap, pie, gauge, XY advanced, region map, tag cloud, …). V₁₀.
- ❌ Dashboard drilldowns, URL drilldowns, dashboard-to-dashboard jumps. P₁ + V₁₀.
- ❌ Custom panel types beyond image/markdown — maps panel = V₁₂, canvas panel = V₁₁.
- ❌ `dashboard_markdown` advanced macros — only static markdown.
- ❌ `dashboard_enhanced` (x-pack) enhanced controls, panel clone, etc. Post-P₁.
- ❌ Visualize **classic** (old visualization editor). **Explicit drop, see §7.**
- ❌ Reporting / screenshot / PDF (V₁₅).

**Acceptance gate**: walkthrough script adds 4 Lens charts + 2 controls + time range to a dashboard, saves and reloads with full state preservation; ES|QL datasource for Lens works at the minimal level.

### 3.3 v0.4 · V₃ — Alerts + Connectors + Cases

**Aligns to**: `x-pack/platform/plugins/shared/{alerting, stack_alerts, triggers_actions_ui, actions, stack_connectors (core subset), cases, rule_registry (minimal), event_log (consumer side), notifications}`.

**Tier 0 pre-required** (P₀): `tasks`, `eventlog`, `actions`, `encryptedobj`, `features`.

**Narrow back-fill allowed**:
- `internal/actions` adds connector types: **PagerDuty, Jira, ServiceNow, Microsoft Teams, OpenAI** (others deferred to V₁₅).
- `internal/rulereg` new package (rule registry — stores rule execution snapshots for Alerts UI history).
- `savedobj` registers `alert`, `connector`, `case`, `case_comment`, `maintenance_window` types.
- Frontend `plugins/triggers_actions_ui` (new plugin, shared by every rule-type owner).

**External dependencies**: none (Email connector requires an SMTP endpoint — user-supplied, not "a backend we ship").

**Scope positive list**:
- Stack Alerts built-in rule types: at minimum `.index-threshold`, `.geo-containment`, `.es-query` (full enumerated list frozen in V₃ child spec, derived from `x-pack/platform/plugins/shared/stack_alerts`).
- Rule creation/edit wizard, schedule, condition, action configuration.
- Connector management: list, create, edit, test-send (encrypted secrets).
- Rule execution history (sourced from `eventlog`) + alert snoozing + maintenance windows.
- Cases: case list, create, comments, attached references (saved object refs), state transitions, assignees, tags, severity.
- Notifications center (top-right bell) aggregating in-app notifications from rules.

**Scope negative list**:
- ❌ Observability-specific rule types (log-threshold, metric-threshold, uptime, SLO burn rate). V₅.
- ❌ Security-specific rule types (detection rules). V₆.
- ❌ ML anomaly detection rule type. V₈.
- ❌ APM rule types. V₉.
- ❌ `actions_enhanced` (dynamic templates, case-linked action). P₁.
- ❌ `timelines` (Security timeline component). V₆.
- ❌ Reporting-generated PDF attachments to cases. V₁₅.

**Acceptance gate**: create an ES-query rule that fires, dispatches Webhook + Slack + creates a Jira issue + appends comment to a case; end-to-end event log visible in the Alerts UI.

### 3.4 v0.5 · V₄ — Index / Data management omnibus

**Aligns to**: `x-pack/platform/plugins/shared/{index_management, ingest_pipelines}`, `src/platform/plugins/shared/{data_view_management, data_view_editor, data_view_field_editor, dev_tools, console}`, `x-pack/platform/plugins/private/{searchprofiler, painless_lab, grokdebugger, runtime_fields}`, `x-pack/platform/plugins/shared/{saved_objects_management, saved_objects_tagging}`.

**Tier 0 pre-required** (P₀): `savedobj` (import/export/bulk), `contentmgmt` (tagging), `features`.

**Narrow back-fill allowed**: `advsettings` (Advanced Settings UI ships here); `contentmgmt` gains NDJSON import/export with reference rewriting.

**External dependencies**: none (all ES REST passthrough).

**Scope positive list**:
- Index Management: indices list + mapping/settings/stats/health, aliases, component templates, index templates, enrich policies, data streams, ILM policy display binding (ILM policy *editing* is V₁₅).
- Ingest Pipelines: list + processor editor + test-execute + versioning.
- Data View Management: data view list + field details + runtime field editor + field formatters.
- Dev Tools: Console (autocomplete + multi-tab + history), Searchprofiler, Painless Lab, Grok Debugger.
- Saved Objects Management: cross-type list, search, bulk delete, tagging, NDJSON import/export, reference graph, conflict resolution.
- Advanced Settings UI (reads/writes `internal/advsettings`).

**Scope negative list**:
- ❌ ILM *policy editor* (V₁₅) — V₄ only *displays* current policy.
- ❌ Snapshot/Restore, Rollup, Transform, CCR, Remote Clusters (V₁₅).
- ❌ Upgrade Assistant (V₁₅).
- ❌ License Management, User & Role management UI (V₁₅, or P₁ as a side effect of features deepening).
- ❌ Logstash Pipelines (V₁₅).

**Acceptance gate**: end-to-end walkthrough: create index template → create data view → create ingest pipeline → Console writes a doc via pipeline → Discover sees result → saved-objects-mgmt exports the bundle → imports to an empty space.

### 3.5 v0.6 · P₁ — Platform second upgrade

P₁ is the only additional platform milestone allowed by the roadmap. Its purpose is to raise P₀'s minimal set to the depth needed by V₅–V₁₅. If, after P₁, any V-milestone still needs to modify Tier 0 (outside narrow back-fill), the roadmap has failed (§5.10 stop #1).

**Goal**: make the next 10 V-milestones never again need to touch Tier 0.

**New / extended capabilities** (each item must be consumed by ≥2 downstream V-milestones):

- **Features/Privileges deepening**: role → capability-set × object granularity. Per-saved-object read/write ACLs stored in `savedobj.permissions`. Consumers: V₆ case privacy, V₇ agent policy segregation.
- **Embeddable deepening**: drilldowns, URL drilldowns, dashboard-to-dashboard jumps, per-panel time range override, filter emission back to global state. Consumers: V₁₀, V₆, V₉.
- **Expression runtime deepening**: async streaming, sub-expressions, Go-side custom-function registration (agents can implement expression functions in Go). Consumers: V₁₁, V₁₀.
- **UI Actions deepening**: full trigger taxonomy, cross-plugin action registry, context menu composition. Consumers: V₁₀, V₆.
- **`internal/extdeps` external-dependency framework**: single package declaring every external component gibana talks to (Fleet Server URL, Gotenberg URL, EMS URL, LLM endpoint, metricbeat cluster), with health check, optional-vs-required flag, and a "Stack Management → External Dependencies" UI page for configuration. Consumers: **all** V₅–V₁₄. Without this, each V would roll its own ad hoc integration.
- **Task Manager extensions**: priority queue, per-space scoped tasks, task history, progress reporting, cancellation. Consumers: V₈ long-running ML jobs, V₉ APM rollups.
- **Alerting framework extension**: rule-type registration API opened to "business plugins." V₅/V₆/V₈/V₉ will each register their own rule types via this API. P₀ had only built-in rule types.
- **i18n bundle-fill foundation**: P₁ is where the locale count is decided (see §5.6). Default heading into P₁: `en + zh`.
- **Saved Objects migrations framework extension**: cross-type migrations, idempotent reference rewriting, rollback strategy. Consumers: every subsequent V that adds new types.

**P₁ forbidden zone** (same as P₀): no new user surfaces, no pre-implementation of cross-V functionality, no capability added for "a future V" unless ≥2 Vs are known to consume it.

**Acceptance gate**: all v0.1–v0.5 walkthrough scripts remain green. Three new smoke proofs: cross-role object-level ACL test, one dashboard→dashboard drilldown example, one expression async-streaming example.

---

## 4. Vertical Slice Catalog — v0.7–v0.17 (V₅–V₁₅)

Coarser granularity than §3 — each entry locks order, alignment scope, external dependencies, and explicit drops. Each V in this section will have its own child spec closer to its start date.

### 4.1 v0.7 · V₅ — Observability (Logs, Metrics, Uptime, SLOs)

**Aligns to**: `x-pack/platform/plugins/shared/{logs_shared, logs_data_access, stack_alerts (observability rule types), dataset_quality, data_quality}`, existing gibana `logs` and `uptime` deepening, new metrics (aligned to Kibana `infra`), uptime/synthetics extensions, **SLO model** (aligned to `slo`).

**Tier 0 pre-required**: P₁ alerting rule-type registration, P₁ `extdeps`, `tasks` priority queue.

**Narrow back-fill allowed**: `savedobj` registers `slo`, `log_view`, `metric_source`, `monitor` (deepened), `rollup_task`; Observability-specific rule types (log-threshold, metric-threshold, uptime-status, SLO burn-rate, custom-threshold) registered to the P₁ rule-type registry.

**External dependencies** (declared via `extdeps`):
- **Synthetics project runner is external** — V₅ manages monitor config + result browsing only. No self-hosted synthetic agent.
- **Metric data must already be in ES** — no collection. elastic-agent / metricbeat required as user-supplied.

**Scope positive list**:
- Logs app: log stream, live tail, log categories (client-side pattern grouping), log entry details, saved views.
- Metrics/Infrastructure app: inventory (hosts/containers/pods), metric explorer, process list, anomaly overlay (placeholder; activates after V₈).
- Uptime/Synthetics: monitor management, alerting (reuses V₃ framework), waterfall view, failed test details.
- **SLO**: SLI definition (custom KQL / APM latency / APM availability / other data sources), rollup computation via background task, burn rate, error budget, SLO list/detail UI.
- Dataset Quality + Data Quality dashboards.

**Scope negative list**:
- ❌ APM-specific service views (V₉).
- ❌ Observability AI Assistant conversational UI (V₁₄).
- ❌ Stack Monitoring (self-monitoring) (V₁₃).
- ❌ **Synthetic monitoring self-hosted runner** — permanent drop.

### 4.2 v0.8 · V₆ — Security Solution

**Aligns to**: entire `x-pack/solutions/security/*` (security app, timelines, endpoint management, threat intel, entity analytics, CSPM UI layer), `x-pack/platform/plugins/shared/{timelines, rule_registry (consumer)}`.

**Tier 0 pre-required**: P₁ object-level ACL (case privacy, rule visibility), rule-type registration, `extdeps`.

**Narrow back-fill allowed**: `savedobj` registers `timeline`, `detection_rule`, `endpoint_policy` (metadata only), `exception_list`, `entity_risk_score`, `case_connector_sync`; Security-specific rule types (query, EQL, ML, threshold, new terms, indicator match) registered to P₁ rule-type registry.

**External dependencies** (hard requirements, no external = V₆ cannot ship):
- **Detection engine is external.** gibana does NOT implement detection rule execution (EQL, indicator match, ML anomaly correlation). V₆ provides: rule CRUD + dispatch to external engine via `extdeps` + consume alerts into rule registry. Acceptable external engines include: (a) an Elastic-supported detection-engine service, if one is available at V₆ start; (b) a user-built equivalent composed from ES Watcher / alerting + EQL query execution; (c) a spike-discovered third option. **Before V₆ starts, a mandatory spike (§6.2 R2) must confirm at least one viable external path exists; if none do, §5.10 stop condition #3 fires.**
- **Endpoint control plane is external.** Endpoint agent isolation/quarantine/run-script commands forwarded via `extdeps` endpoint-control API. gibana never talks to endpoint agents directly.
- **Threat intel feeds are external.**

**Scope positive list**:
- Alerts table + Timeline investigation view (drag field to timeline, EQL query builder, pin, note, save timeline template).
- Detection rules: list, creation wizard (aligned to 6 rule types), exceptions, value lists, MITRE ATT&CK mapping.
- Hosts / Users / Network analysis views.
- Cases (reuses V₃ framework + Security-specific field extensions).
- Endpoint management: endpoints list, policies, response actions (via `extdeps`).
- Entity analytics: risk-score display (computation remains external).

**Scope negative list**:
- ❌ Detection engine self-hosted execution — permanent drop.
- ❌ Endpoint agent local binary — permanent drop.
- ❌ CSPM / KSPM data collection — external.
- ❌ Osquery agent itself — V₁₅ long tail UI, agent always external.

### 4.3 v0.9 · V₇ — Fleet UI

**Aligns to**: `x-pack/platform/plugins/shared/{fleet, content_connectors}`, `automatic_import` (package creation wizard).

**Tier 0 pre-required**: P₁ `extdeps`, object-level ACL (agent policy segregation).

**Narrow back-fill allowed**: `savedobj` registers `package_policy`, `agent_policy`, `fleet_package_install`, `preconfigured_output`, `fleet_server_host`, `enrollment_api_key` (encrypted), `package_asset`.

**External dependencies** (hard requirements):
- **Fleet Server is external.** gibana does NOT run a Fleet Server. All agent registration, policy distribution, and action queueing go through the external Fleet Server via `extdeps.fleet_server` adapter: health check, enrollment token create/revoke proxy, agent list/status proxy, package install proxy.
- **Elastic Package Registry is external** — package browsing/install pulls from Elastic EPR or user-configured private registry.
- **elastic-agent binary is external.**

**Scope positive list**:
- Integrations browse/install (category browse, search, README, variable config, data streams list).
- Agent policies CRUD + package policy attachment.
- Agents list, details, status/actions (upgrade / unenroll / reassign policy / diagnostic pull).
- Fleet settings (Fleet Server hosts, outputs, proxies, agent binary download sources).
- Enrollment token management.
- Automatic import wizard (sample log → package draft).
- Package upgrade workflow.

**Scope negative list**:
- ❌ Fleet Server implementation — permanent drop.
- ❌ agent binary build — permanent drop.
- ❌ Agentless integrations control plane — external.

### 4.4 v0.10 · V₈ — ML UI

**Aligns to**: `x-pack/platform/plugins/shared/{ml, aiops, inference, inference_endpoint}`, Trained Models (part of ML).

**Tier 0 pre-required**: P₁ task manager long-running tasks + progress reporting, rule-type registration (ML rule).

**Narrow back-fill allowed**: `savedobj` registers `ml_job`, `ml_datafeed`, `ml_filter`, `dfa_job`, `trained_model_alias`, `inference_endpoint_config`; ML rule type registered.

**External dependencies**:
- **ES ML backend.** All anomaly detection / DFA / trained model execution goes through ES `_ml` API (already part of ES). gibana does not reimplement ML operators.
- **Inference endpoint is external.** OpenAI / Hugging Face / self-hosted inference wired via `extdeps.inference_endpoint`.

**Scope positive list**:
- Anomaly Detection full flow: job wizard (single metric / multi metric / population / advanced), job management, datafeed, anomaly explorer, single metric viewer, forecasting.
- DFA: outlier detection, classification, regression wizards + result browsing.
- Trained Models page: model list, deploy/stop, test inference, pipeline integration.
- AIOps: log rate analysis, log pattern analysis, change point detection.
- Inference endpoint management (OpenAI, HF, ELSER, E5, …).
- Data visualizer (upload file → index).
- ML rule type (registered to V₃ framework).
- Discover field-suggestion ML weighting (back-fill to V₁).

**Scope negative list**:
- ❌ ML operator self-implementation — permanent drop (always ES-backed).
- ❌ Observability AI Assistant conversation UI — V₁₄.

### 4.5 v0.11 · V₉ — APM

**Aligns to**: `x-pack/platform/plugins/shared/apm_sources_access` + the APM solution plugin, `profiling`, `stack_alerts` APM rule types, `discover_shared` (APM data source extensions).

**Tier 0 pre-required**: P₁ embeddable drilldowns, rule-type registration.

**Narrow back-fill allowed**: `savedobj` registers `apm_service_group`, `apm_custom_dashboard`, `apm_settings`; APM rule types (latency, error count, anomaly, custom) registered.

**External dependencies**:
- **APM data already in ES.** V₉ does not collect. Requires elastic-agent / APM Server running.
- **Profiling data already in ES.**

**Scope positive list**:
- Services list + Service detail (overview, transactions, errors, metrics, logs, infra, profiling links).
- Transactions / traces / spans detail + waterfall + span links.
- Service map (graph algorithm rendered by a gibana-native UI component; graph data from ES pre-aggregation).
- Correlations (latency/error correlation analysis).
- Dependencies view.
- Mobile / Frontend APM.
- Continuous profiling UI.
- APM rule types.
- Discover APM data source extensions (`discover_shared` alignment).

**Scope negative list**:
- ❌ APM Server self-hosted — permanent drop.
- ❌ APM agent libraries — permanent drop.
- ❌ Continuous profiling collector — external.

### 4.6 v0.12 · V₁₀ — Lens full + ES|QL viz + remaining vis_types

**Aligns to**: `x-pack/platform/plugins/shared/lens` full, `src/platform/plugins/shared/vis_types/*` full set, `chart_expressions`, `expressions` (P₁-deepened, consumer side), `event_annotation` + `event_annotation_listing`, `esql` visualization side.

**Tier 0 pre-required**: P₁ expression async streaming + sub-expressions, embeddable drilldowns, ui-actions cross-plugin.

**Narrow back-fill allowed**: every new vis_type's expression function implementation (all routed through the P₁-opened Go-side registration path).

**External dependencies**: none.

**Scope positive list**:
- Lens **all** chart types + **all** dimension configurations (breakdown, split, reference line, annotations, formula field, partition metric, grouped bar, stacked, percentile, top values, significant terms, filter ratio, …).
- ES|QL-driven Lens charts (no longer limited to V₁ datatable).
- Event annotations (timeline annotations as their own saved object type, attachable to any Lens chart).
- Lens → Discover deep link, Lens → Canvas deep link.
- Chart suggestion engine (field input → recommended chart type).
- Global chart color mapping.
- Remaining vis_types (pie, treemap, heatmap, gauge, tag cloud, etc.) delivered as Lens chart types. **No classic editor entry point.**

**Scope negative list**:
- ❌ Visualize classic editor — **explicit drop, §7**.
- ❌ Region Map legacy component — replaced by V₁₂ Maps.

### 4.7 v0.13 · V₁₁ — Canvas

**Aligns to**: `x-pack/platform/plugins/private/canvas`.

**Tier 0 pre-required**: P₁ expression deepening.

**Narrow back-fill allowed**: Canvas workpad saved object type + asset management (images, fonts, backgrounds).

**External dependencies**: none (Canvas expression runtime is **self-built** — this is the largest cost within V₁₁, but externalizing it is more expensive than building it, because Canvas runtime in Kibana is an in-process component).

**Scope positive list**:
- Workpad editor (pages, layout, freeform canvas).
- Expression editor (right-side code panel with live preview).
- Canvas elements: image, markdown, chart, plot, metric, shape, progress, pie, dropdown filter, time filter, ….
- Data sources: ES DSL, ES|QL, time series.
- Asset upload + management.
- Workpad PDF/PNG export is routed via V₁₅ Reporting or external; V₁₁ itself guarantees only screen rendering alignment.
- Presentation mode / autoplay.

**Scope negative list**:
- ❌ Workpad static site generation (marginal upstream).
- ❌ Canvas-as-dashboard-panel bidirectional editing — embed is read-only.

### 4.8 v0.14 · V₁₂ — Maps

**Aligns to**: `x-pack/platform/plugins/private/maps`, `src/platform/plugins/shared/maps_ems`, `file_upload`.

**Tier 0 pre-required**: P₁ embeddable drilldowns.

**Narrow back-fill allowed**: `savedobj` registers `map`, `layer_descriptor`.

**External dependencies** (hard requirements):
- **MVT tile service is external.** gibana does not host a tile server. Default routes to `extdeps.ems` (Elastic Maps Service public endpoint or user-mirrored EMS). ES-aggregation layers (geotile_grid / geo_grid) come from ES API directly.
- **Geocoding is external.**

**Scope positive list**:
- Maps editor + layer configuration (EMS vector, ES document, ES aggregation, heatmap, point-to-point, vector tile, geolines).
- Layer style engine (data-driven styling, icon ramps, color gradients, label rules).
- Filter-by-map-bounds → global filter.
- Dashboard map panel embed (depends on P₁ embeddable).
- Static region maps, time animation (time slider on map).
- File upload (CSV/GeoJSON → ES bulk index).

**Scope negative list**:
- ❌ Self-hosted MVT tile service — permanent drop.
- ❌ Routing/navigation — never existed in Kibana Maps.

### 4.9 v0.15 · V₁₃ — Stack Monitoring

**Aligns to**: `x-pack/platform/plugins/private/monitoring`, `monitoring_collection`.

**Tier 0 pre-required**: P₁ `extdeps`.

**Narrow back-fill allowed**: `monitoring` data view bundle + rule types (CPU, memory, shard, license expiry, version mismatch).

**External dependencies** (hard requirements):
- **Stack self-monitoring collection is external.** User must already have elastic-agent / metricbeat collecting ES / Kibana / Logstash / Beats / Enterprise Search metrics to the monitoring indices. **gibana's own runtime metrics** (gibana CPU, request rate, alert tick latency) collection strategy — register as a metricbeat module OR expose Prometheus `/metrics` on gibana (§5.7 ships this on gibana from P₀) — final decision deferred to V₁₃ child spec.

**Scope positive list**:
- Cluster overview / nodes / indices / shards.
- Kibana / gibana self-monitoring views (CPU, memory, requests, response time).
- Logstash pipelines monitoring.
- Beats / Agent monitoring.
- Monitoring rule types (the few built-in alerts).
- License / version / deprecation entry point.

**Scope negative list**:
- ❌ Collection itself — permanent external.

### 4.10 v0.16 · V₁₄ — Graph + Workflows + Observability AI Assistant + Agent Builder

**Aligns to**: `x-pack/platform/plugins/private/graph`, `x-pack/platform/plugins/shared/{workflows_management, workflows_execution_engine, workflows_extensions, observability_ai_assistant, observability_ai_assistant_management, agent_builder, agent_builder_platform, onechat, ai_assistant_management, ai_infra}`.

Four otherwise-independent subsystems are bundled because they all depend heavily on external LLM / workflow engines and share `extdeps` adapter types.

**Tier 0 pre-required**: P₁ `extdeps`, task manager long-running.

**Narrow back-fill allowed**: `savedobj` registers `graph_workspace`, `workflow`, `workflow_run`, `ai_conversation`, `ai_connector`, `agent_config`; `extdeps.llm_endpoint` adapter ships here.

**External dependencies** (hard requirements):
- **LLM endpoint is external.** OpenAI / Anthropic / Azure / self-hosted, all via `extdeps.llm_endpoint`.
- **Workflow execution engine is external OR minimally embedded.** Whether gibana embeds a cut-down workflows runtime is deferred to V₁₄ child spec.
- **Agent Builder runtime is external** — onechat conversation/tool-call engine.

**Scope positive list**:
- Graph exploration app (nodes/edges, query, expansion).
- Workflows management (list, editor, run history, schedule).
- Observability AI Assistant conversation panel (right-side flyout, context-aware, tool calls to gibana internal APIs).
- Agent Builder (agent definition, tool registration, conversation, eval).
- AI Assistant Management (connector, knowledge base).

**Scope negative list**:
- ❌ LLM self-hosted — permanent external.
- ❌ Vector store self-hosted for knowledge base — rides on ES `inference` pipeline, inherits V₈ capability.

### 4.11 v0.17 · V₁₅ — Long tail + Reporting + remaining Stack Management

**Aligns to** (every remaining Kibana plugin not yet claimed):
- `x-pack/platform/plugins/shared/osquery`
- `x-pack/platform/plugins/private/{index_lifecycle_management, snapshot_restore, transform, rollup, cross_cluster_replication, remote_clusters, upgrade_assistant, watcher, license_management, logstash, banners, custom_branding, drilldowns (enhanced), reporting, screenshotting, screenshot_mode}`
- `src/platform/plugins/shared/share`, `telemetry`, `telemetry_collection_manager`, `telemetry_management_section`, `usage_collection`, `newsfeed`, `no_data_page`
- `src/platform/plugins/private/{kibana_overview, kibana_usage_collection, links, image_embeddable, input_control_vis, vis_default_editor, vis_type_markdown, vis_types, intercepts, data_usage}`
- `x-pack/platform/plugins/private/translations` (actual bundle delivery)
- `x-pack/platform/plugins/shared/event_log` management UI
- remaining `stack_connectors` types
- `notifications` full completion

**External dependencies**:
- **Reporting: headless rendering is external.** Reporting provides PDF/PNG export UI for Discover / Dashboard / Canvas / Lens; rendering happens via `extdeps.screenshot_service` (Gotenberg / Playwright service / self-hosted headless-chromium pod). gibana does NOT run Chromium.

**Scope positive list**:
- Every listed plugin at minimum user-valuable level.
- Reporting: Discover / Dashboard / Canvas / Lens export entry points + task queue (reuses `tasks`) + result download.
- Watcher (thin UI over ES Watcher API).
- ILM policy editor.
- Snapshot/Restore repo + policy + snapshot management.
- Transform job management (reuses V₈ pattern).
- Rollup / CCR / Remote Clusters CRUD UIs.
- Upgrade Assistant deprecation list + fix wizards.
- License Management upload/view.
- Logstash Pipelines management.
- Custom Branding / Banners / Newsfeed / Intercepts.
- i18n bundle delivery (decided in P₁, executed here).
- Telemetry opt-in/out UI (collection destination depends on whether upstream Elastic or disabled).

**Scope negative list**:
- ❌ Any Kibana 9.3.3 plugin not named in V₁–V₁₅. **This list is a closed set**; anything discovered missing goes into the Known Gap tracker and triggers a §5.10 stop condition if it changes the spec boundary.

### 4.12 v1.0 — Alignment acceptance sprint

Not a new milestone. After V₁₅ passes, a one-time acceptance pass:

1. **Plugin alignment checklist.** Every Kibana 9.3.3 plugin directory (estimated ~170) checked off against a delivering gibana milestone. Any un-checked plugin is either an explicit drop (§7) or a Known Gap that blocks v1.0.
2. **Regression corpus pass.** Every walkthrough script from P₀ through V₁₅ (estimated 150+) runs green.
3. **Known Gap reconciliation.** Written justification for every remaining gap — typically only the explicit drops (Visualize classic editor, Fleet Server self-hosted, detection-engine self-hosted, etc.).
4. **v1.0 release.**

---

## 5. Cross-Cutting Concerns

### 5.1 External dependencies as first-class

Because L3 mandates external components for heavy backends, "what gibana does not do" must be visible and manageable in the product.

- **`internal/extdeps`** (introduced in P₁) is the sole entry point for external dependencies. No V-milestone may call an external service except through it. Forbidden: V-milestone code that issues ad-hoc `http.Get(fleetServerURL)` or reads environment variables directly for external URLs.
- **Stack Management → External Dependencies page** (introduced in P₁): lists each external component (name / kind / URL / health / optional-or-required / list of features that depend on it). Users can see "if this dependency disappears, features X, Y, Z are disabled."
- **Startup policy**: gibana never fails to start because an external dependency is unreachable. Each feature self-gates on its extdep health state: healthy → feature visible; unhealthy → feature shows "Unavailable: depends on {name}" with a link to the External Dependencies page.
- **Declaration requirement**: every V-milestone child spec **must** list the extdeps it *reads* and the extdeps it *writes* (e.g. package install is a "write" operation). Master spec maintains a reverse extdep → using-milestone table (extended with every V).
- **New adapter kinds may only be added in P₁.** P₀ defines the framework shell; V-milestones may only consume already-registered adapter kinds.

### 5.2 Four-layer testing gate

Every milestone must pass all four layers before merging. Missing any layer = not mergeable.

1. **Unit / package layer.** Go and frontend unit tests. Coverage thresholds declared per milestone child spec (default ≥80% line coverage, 100% on critical paths). Runs via `make test`.
2. **Integration layer.** Tests against a real Elasticsearch via docker-compose, pinned to the ES version that ships with Kibana 9.3.3.
3. **Walkthrough layer.** Every milestone delivers at least one walkthrough script: markdown steps + expected screenshots + an automated version (gstack / playwright / equivalent). Script steps are **ported from the equivalent scenario in Kibana 9.3.3**, not invented locally. A passing walkthrough is the factual proof that the milestone is aligned.
4. **Regression layer.** Every walkthrough script from every previous milestone re-runs green. P₀ seeds ~7–10 scripts; V₁₅ will have 150+ in the corpus. CI runs this set.

**Non-gate recommendation**: before each V-milestone merge, run an adversarial review (e.g. `codex challenge` or independent agent) against the "100% alignment" claim. Any discovered divergence → Known Gap list.

### 5.3 Quality gates between milestones

```
milestone N complete
    ↓
four-layer test gate (§5.2), all green
    ↓
external-dependency health-check script passes (all extdeps up or flagged as unavailable correctly)
    ↓
Known Gap tracker updated; no single milestone adds ≥4 new gaps (§6.2 R5) AND
    the net gap delta across any two consecutive milestones is non-positive — otherwise
    §5.10 stop condition #2 fires. Items in §7 (explicit drops) are NOT counted as gaps.
    ↓
docs/platform/capabilities.md updated by the milestone's closing agent
    ↓
milestone N+1 child spec written, self-reviewed, user-approved
    ↓
milestone N+1 may start
```

"Known Gap must not grow monotonically" is the roadmap's early-warning alarm. If N+1 starts with more gaps than N, the alignment scoping has drifted.

### 5.4 Docs and spec organization

- **Master spec** (this document): `gibana/docs/superpowers/specs/2026-04-11-100pct-kibana-parity-roadmap-design.md`. Describes the entire roadmap. Scope is not edited post-approval; only errors are corrected via a formal revision (§5.10).
- **Milestone child spec**: written before each milestone begins at `gibana/docs/superpowers/specs/YYYY-MM-DD-<milestone-id>-<name>-design.md`. Goes through its own brainstorming → spec → plan cycle. Child spec opens with a reference to the master spec § and a short "deviations from master spec" block (normally empty).
- **Implementation plan** (per milestone): `gibana/docs/superpowers/plans/YYYY-MM-DD-<milestone-id>-plan.md`. The final document agents read before executing.
- **Walkthrough corpus**: `gibana/test/walkthroughs/<milestone-id>/*.md` (steps) + `*.ts` or `*.go` (automation).
- **Live platform capability sheet**: `gibana/docs/platform/capabilities.md`. Updated at the end of every milestone with new capabilities and updated forbidden zones.
- **External-dependency catalog**: `gibana/docs/platform/external-dependencies.md`. Every extdep adapter kind + consumers + alternatives.

### 5.5 Security / encryption / secrets

- **Single master key.** gibana preserves its current design: `security.encryptionKey` drives `security.DeriveKeys` for session keys, and P₀'s `encryptedobj` derives a separate AES-GCM key for encrypted fields. Operators still configure exactly one secret (`KIBANA_SECURITY_ENCRYPTIONKEY`).
- **Key rotation** spec goes into P₁ (prerequisites deferred).
- **Connector secrets, Fleet enrollment tokens, ML inference API keys, LLM API keys** all store as encrypted saved objects. Plaintext is never persisted, never logged.
- **CSRF.** `httpx.CSRFMiddleware` + `kbn-xsrf` header requirement preserved throughout. No "legacy header-optional" backdoor at any milestone.
- **Audit log** ships in V₁₅. V₆ Security Solution explicitly does NOT depend on a gibana audit log; any compliance story relies on external audit collection until V₁₅.

### 5.6 i18n policy

- **From P₀**: all **new** code strings must route through `services/i18n.translate('key', { defaultMessage })`. Hard-coded strings in new code are forbidden.
- **Existing strings** are not migrated in P₀.
- **Locale count** is decided in P₁, among three candidates:
  - (a) `en` only — cheapest; UI permanently English.
  - (b) `en + zh` — default.
  - (c) full Kibana locale set (`en/zh-CN/ja-JP/fr-FR/de-DE/...`) — strictest parity, most expensive.
- Master spec currently assumes **(b)** heading into P₁; revisable in the P₁ brainstorm.

### 5.7 gibana self-observability

gibana's own observability must be in place from P₀:

- **Structured logs** (JSON, stdout) via `httpx.Logging` + Go `log/slog`.
- **Prometheus `/metrics` endpoint**: request rate / latency / error rate / active sessions / task queue depth / scheduler tick count / ES client pool state. **Live from P₀**, not deferred to V₁₃.
- **`/api/status` health endpoint** is extended (post-P₁) to list all extdep health states.
- **Traces**: opt-in OpenTelemetry export to an external collector via `extdeps.otel_endpoint`. Milestone unfixed, but the framework is allowed from P₀.

### 5.8 Versioning and releases

- **gibana's own version numbers follow SemVer**: `v0.1.0` → `v0.2.0` → … → `v1.0.0`. gibana's version is NOT tied to Kibana's version — because L2 means we don't carry storage/API compatibility, there is no reason to match version numbers.
- **Every milestone = one git tag + one GitHub release.** Release notes MUST include: new features, list of aligned Kibana plugins, Known Gap diff, external dependency changes, migration guide for gibana users of the prior version.
- **Kibana baseline version is locked to 9.3.3.** Specifically a pinned upstream git commit (§6.1 A3). If upstream ships 10.x or new plugins during the roadmap, gibana does **not** chase them; that work becomes a v2.0 roadmap brainstormed separately.

### 5.9 AI agent orchestration

Because execution is agent-driven (L4 / v-β):

- **Every milestone plan is both a human plan and an agent dispatch brief.** Every task declares: input file paths, output artifacts, forbidden boundaries, verification commands.
- **Parallelism first.** Within a milestone, tasks split into as many independent blocks as possible. Dependency edges declared as DAG via `TaskCreate` `addBlockedBy`. `superpowers:dispatching-parallel-agents` is used whenever ≥2 blocks are independent.
- **Subagent isolation**. Each independent block runs in its own git worktree (`superpowers:using-git-worktrees`) and merges after review.
- **Forced code review.** Every block passes `superpowers:requesting-code-review` before being marked done.
- **Agents may not self-declare done.** Master spec enforces: an agent's own "task complete" claim is insufficient; verification (§5.2 Layer 3 walkthrough) must pass and a human or reviewing agent must sign off.

### 5.10 Stop / pivot conditions

Any of the following mandates a pause and a master-spec revision brainstorm:

1. **A third platform milestone becomes necessary.** After P₁, some V-milestone needs Tier 0 capability outside its narrow back-fill. Means §1.4's two-P-only rule has failed — the P₀/P₁ scope judgement was wrong or §C split was wrong. Stop and redesign.
2. **Known Gap grows monotonically across two consecutive milestones.** The alignment criterion is unrealistic. Stop and re-scope.
3. **Any external dependency is proven infeasible.** E.g. no acceptable external detection engine exists, and self-building it would cost > remaining milestones combined. Decide: accept permanent gap, self-build, or formally drop that subsystem.
4. **Kibana 10.x ships and incompatibly rewrites ≥ 5 plugins.** Roadmap baseline re-anchor or permanent 9.3.3 freeze.
5. **User adjusts any L1–L4 decision** — recorded as a formal revision, never a silent change.

---

## 6. Assumptions and Roadmap-Level Risks

### 6.1 Core assumptions

If any of these fails, the entire roadmap is invalidated and must be re-brainstormed.

| # | Assumption | Failure behavior |
|---|---|---|
| **A1** | `.kibana` index is gibana's sole persistence layer. No migration to Postgres / SQLite / etc. ever. | If a milestone discovers ES cannot hold some data (e.g. ML model checkpoints), that data routes to an extdep — no new persistence layer. |
| **A2** | Elasticsearch 8.x (the version paired with Kibana 9.3.3, ~8.15+) is the bound backend. OpenSearch / older ES / protocol-compatible forks are explicitly unsupported. | Unsupported platforms go into §7 explicit drops. |
| **A3** | Kibana 9.3.3 source tree, pinned to a specific upstream git commit, is the sole alignment reference. No chasing upstream patches, including hypothetical 9.3.4. | A bug that upstream later fixes is not reflexively fixed in gibana; revisit at v2.0. |
| **A4** | `@elastic/eui` remains the frontend component library and keeps API compatibility across the roadmap duration. | EUI major version break → one-off P-milestone evaluation; may violate the "only two P-milestones" rule. |
| **A5** | Apache 2.0 permits reading Kibana source for alignment, porting test fixtures, and replicating UI layouts and copy. X-pack (ELv2 + SSPL) is consulted only for user-visible behavior; gibana writes independent implementations, never ports x-pack code. | If a subsystem's behavior is too idiosyncratic to clean-room, escalate: legal review, or drop the subsystem. |
| **A6** | AI agents can sustain 12–24 months of roadmap-level work without accumulating invisible technical debt, provided §5.9 orchestration rules are enforced. | If debt accumulates (discovered via code review) a cleanup milestone is needed — but cleanup milestones violate the two-P-only rule, so this triggers §5.10 stop #1. |
| **A7** | "UI 100% alignment" is adjudicated by the user (project owner). Agent judgements are advisory; final walkthrough sign-off is human. | Without the owner's review, the roadmap stalls. Owner's review bandwidth is the upper bound on roadmap pace. |

### 6.2 Roadmap-level risks and mitigations

| # | Risk | Mitigation | Early warning signal |
|---|---|---|---|
| **R1** | **Lens scope mis-estimate.** The V₂-minimal-4-charts / V₁₀-everything-else split may fail at V₂ or V₁₀ because Lens's internal state machine is tightly coupled to its expression runtime. | P₁ expression deepening includes a Lens deep-dive sub-task. V₁₀ child spec drafting begins at V₂ completion, not at V₁₀ start. | V₂ child spec cannot concretely name the 4 charts' expression pipelines. |
| **R2** | **No feasible external detection engine.** V₆ depends on an external detection engine existing. If none does, V₆ either self-builds (cost ≈ 2× V₆) or degrades to "alerts CRUD + Timeline only, no detection execution" — breaking 100% alignment. | **Pre-V₆ spike (mandatory).** Before V₆ starts, investigate ≥2 external paths (Elastic's own detection-engine service; a user-built ES + Watcher composition). If both fail, §5.10 stop #3 fires. | Spike finds neither path viable. |
| **R3** | **EUI version drift.** Kibana 9.3.3 ships with a specific EUI major (~95+). If gibana's current EUI version differs, all frontend components may need updating. | First P₀ task: diff current gibana EUI vs. Kibana 9.3.3 EUI. Record diff in master spec. If majors differ, do the pin + migration as part of P₀, not later. | `frontend/package.json` diff reveals major-version mismatch. |
| **R4** | **Walkthrough maintenance cost explodes.** By V₁₅ the regression corpus has 150+ scripts and ES startup + Playwright init constant costs dominate CI time. | **Layered CI from P₀**: 5-minute core smoke per commit; full walkthrough nightly. Master spec commits to this split up front. | Per-commit CI exceeds 20 minutes. |
| **R5** | **Known Gap list self-inflates.** Each milestone adds "we couldn't do X" items until v1.0's gap list is so long that "100% alignment" is meaningless. | Every child spec's gap additions require user sign-off. Master spec maintains incremental gap column. Any milestone adding ≥4 new gaps triggers §5.10 stop #2. | A single milestone adds ≥4 gaps. |
| **R6** | **Spec drift from implementation.** Master spec and code silently diverge, especially under parallel agent work. | Every milestone review includes a "spec ↔ code consistency audit" agent producing a diff list; drift > 5 items → formal reconciliation before next milestone starts. | Audit agent finds ≥5 drifts. |
| **R7** | **Roadmap duration exceeds Kibana 9.3.3 support window.** By mid-roadmap, Kibana 9.3.3 itself is EOL; gibana is aligning to an unmaintained target. | Accepted by A3. Product-positioning risk only: around V₈, publicly reposition gibana as "an ES-native client, not a Kibana replacement" to avoid user expectation drift. | Users start asking "when does gibana ship 9.4 features." |
| **R8** | **ES\|QL evolves faster than gibana.** ES\|QL is an actively developed ES query language; we lock to 9.3.3's ES\|QL snapshot. | Same as R7 (A3 lock). New functions are v2.0 scope. | — |
| **R9** | **Test ES cluster resource cost.** Walkthrough runs need ES with sample data; by V₅+ the fixture set (APM, Security, ML) balloons. | Fixtures consolidated in `gibana/test/fixtures/`. Loader scripts are scripted and incremental. Test ES runs small (512MB heap). Smoke-only, no performance. | CI OOMs on ES. |
| **R10** | **User changes an L1–L4 decision mid-roadmap.** E.g. decides mid-V₅ to drop to L2=B. Half of prior alignment work wastes. | Allowed, but must go through a formal master-spec revision brainstorm. Affected work is inventoried and marked retire/cold-store. No silent changes. | — |

---

## 7. Explicit Drops (will-not-do list)

These features are explicitly NOT in gibana's 100% alignment commitment. They are drops, not gaps — declared up front, in writing.

- **Visualize classic editor** (legacy visualization editor replaced by Lens in Kibana itself). Upstream is actively deprecating it; gibana skips straight to Lens. Vis types historically exposed via the classic editor are delivered as Lens chart types in V₁₀.
- **Fleet Server** — self-hosted implementation. V₇ ships UI on top of an external Fleet Server.
- **Security Solution detection engine** — self-hosted rule execution. V₆ ships UI on top of an external detection engine (pre-V₆ spike required, §6.2 R2).
- **Endpoint agent binary / endpoint local control plane** — always external to gibana. V₆ only forwards response actions.
- **Synthetic Monitoring runner** — always external.
- **Stack Monitoring collection agent** — always external (metricbeat / elastic-agent required).
- **Reporting headless rendering** — always external (Gotenberg / Playwright / headless-chromium pod).
- **MVT tile service** — always external (EMS or user mirror).
- **Geocoding service** — always external.
- **ML operators** — always backed by Elasticsearch `_ml`. Never self-implemented in gibana.
- **APM Server and APM agent libraries** — always external.
- **Continuous profiling collector** — always external.
- **LLM runtime** — always external.
- **CSPM / KSPM data collection** — always external.
- **Kibana plugin manifest system + Kibana feature/privilege framework** — incompatible with L2; gibana has its own `internal/features`.
- **OpenSearch / older Elasticsearch / protocol-compatible forks** — unsupported platform.

If any item here becomes feasible later (e.g. a suitable external service ceases to exist), it is re-brainstormed, not silently moved.

---

## 8. Known Gap Tracker (seeded empty)

`docs/platform/known-gaps.md` is the live tracker, updated per milestone. At the close of each milestone, the tracker records:

- **New gaps introduced this milestone** (should always be ≤3; ≥4 triggers §5.10 stop #2)
- **Gaps closed this milestone**
- **Net delta** (must be ≤0 in steady state; positive delta two milestones in a row triggers §5.10 stop #2)
- **Current gap list** with root-cause link to the relevant milestone spec

The tracker starts empty. Items in §7 (explicit drops) are NOT gaps — they are deliberate out-of-scope decisions, tracked in a separate "permanent drops" section.

---

## 9. Meta — how to use this spec

- **Before starting a milestone**: derive a child spec from the relevant master section (§2 for P₀, §3/§4 for V-milestones, §3.5 for P₁). Run the brainstorming skill on the child spec. Submit for user approval. Only then write the implementation plan.
- **During a milestone**: consult §5.9 for agent orchestration, §5.5 for security, §5.1 for external deps, §5.2 for test gates.
- **At the end of a milestone**: run the §5.3 quality gate, update `docs/platform/capabilities.md`, `docs/platform/external-dependencies.md`, and `docs/platform/known-gaps.md`. Trigger `superpowers:finishing-a-development-branch`.
- **If something feels wrong**: check §5.10 stop conditions. A stop is not a failure — it is a signal that the spec needs revision.

---

**End of master spec.**

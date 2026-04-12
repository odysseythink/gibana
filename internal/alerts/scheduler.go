// internal/alerts/scheduler.go
package alerts

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spaces"
)

// Scheduler polls all rules across all spaces and runs the ones that are due.
type Scheduler struct {
	store     *savedobj.Store
	svc       *Service
	spacesSvc *spaces.Service

	esURL      string
	esClient   *http.Client
	esUser     string
	esPass     string
	httpClient *http.Client // for webhooks

	tickInterval time.Duration
	minFireGap   time.Duration // throttle between webhook fires per rule

	stop chan struct{}
	wg   sync.WaitGroup
}

func NewScheduler(
	store *savedobj.Store,
	svc *Service,
	spacesSvc *spaces.Service,
	esURL string,
	esClient *http.Client,
	esUser, esPass string,
) *Scheduler {
	return &Scheduler{
		store:        store,
		svc:          svc,
		spacesSvc:    spacesSvc,
		esURL:        esURL,
		esClient:     esClient,
		esUser:       esUser,
		esPass:       esPass,
		httpClient:   &http.Client{Timeout: 15 * time.Second},
		tickInterval: 10 * time.Second,
		minFireGap:   5 * time.Minute,
		stop:         make(chan struct{}),
	}
}

// Start begins the scheduler loop. Call Stop to halt it.
func (s *Scheduler) Start(ctx context.Context) {
	s.wg.Add(1)
	go s.loop(ctx)
	slog.Info("Alert scheduler started", "tick", s.tickInterval)
}

// Stop signals the loop to exit and waits for it to finish.
func (s *Scheduler) Stop() {
	close(s.stop)
	s.wg.Wait()
	slog.Info("Alert scheduler stopped")
}

func (s *Scheduler) loop(ctx context.Context) {
	defer s.wg.Done()
	ticker := time.NewTicker(s.tickInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-s.stop:
			return
		case <-ticker.C:
			s.tick()
		}
	}
}

func (s *Scheduler) tick() {
	// Iterate all spaces, then all rules in each
	spacesList, err := s.spacesSvc.List()
	if err != nil {
		slog.Warn("alerts: failed to list spaces", "error", err)
		return
	}
	// Always include the default space even if Spaces.List() returns empty
	// (e.g., very fresh cluster where EnsureDefault hasn't run yet)
	seen := map[string]bool{}
	for _, sp := range spacesList {
		seen[sp.ID] = true
	}
	if !seen[spaces.DefaultSpaceID] {
		spacesList = append(spacesList, spaces.Space{ID: spaces.DefaultSpaceID})
	}

	now := time.Now()
	for _, sp := range spacesList {
		rules, err := s.svc.List(sp.ID)
		if err != nil {
			slog.Warn("alerts: failed to list rules", "space", sp.ID, "error", err)
			continue
		}
		for i := range rules {
			r := rules[i]
			if !r.IsDue(now) {
				continue
			}
			s.ExecuteRule(sp.ID, &r)
		}
	}
}

// ExecuteRule runs a single rule regardless of schedule. Used by tick and by the
// HTTP "Run now" handler.
func (s *Scheduler) ExecuteRule(namespace string, rule *Rule) {
	now := time.Now()
	rule.LastRunAt = &now

	// 1. Resolve the data view → index pattern
	indexPattern, err := s.resolveDataView(namespace, rule.DataViewID)
	if err != nil {
		rule.LastStatus = "error"
		rule.LastError = "data view not found: " + err.Error()
		s.persist(namespace, rule)
		return
	}

	// 2. Discover searchable fields via field_caps so query_string gets a
	// concrete fields array. Elastigo's query_string implementation does NOT
	// accept fields:["*"] (treats it as a literal field name), so we must
	// enumerate text/keyword fields just like Discover does in Phase 2.
	searchableFields, _ := s.getSearchableFields(indexPattern)

	// 3. Build query
	body := s.buildQuery(rule, searchableFields)

	// 3. Hit ES
	hitCount, err := s.runSearch(indexPattern, body)
	if err != nil {
		rule.LastStatus = "error"
		rule.LastError = err.Error()
		s.persist(namespace, rule)
		return
	}
	rule.LastHitCount = hitCount
	rule.LastError = ""

	// 4. Evaluate threshold
	fired := evaluate(hitCount, rule.Threshold, rule.Comparator)

	// 5. Fire webhook if needed (with throttle)
	if fired {
		rule.LastStatus = "firing"
		throttled := rule.FiredAt != nil && now.Sub(*rule.FiredAt) < s.minFireGap
		if !throttled && rule.WebhookURL != "" {
			if err := s.sendWebhook(rule); err != nil {
				slog.Warn("alerts: webhook failed", "rule", rule.Name, "error", err)
				rule.LastError = "webhook failed: " + err.Error()
			} else {
				rule.FiredAt = &now
				slog.Info("alerts: rule fired", "rule", rule.Name, "hits", hitCount)
			}
		}
	} else {
		rule.LastStatus = "ok"
	}

	s.persist(namespace, rule)
}

func evaluate(hitCount, threshold int, comparator Comparator) bool {
	switch comparator {
	case ComparatorGT:
		return hitCount > threshold
	case ComparatorLT:
		return hitCount < threshold
	case ComparatorEQ:
		return hitCount == threshold
	}
	return false
}

func (s *Scheduler) persist(namespace string, rule *Rule) {
	if _, err := s.svc.Update(namespace, rule); err != nil {
		slog.Warn("alerts: failed to persist rule state", "rule", rule.Name, "error", err)
	}
}

func (s *Scheduler) resolveDataView(namespace, dvID string) (string, error) {
	// Data views are saved as index-pattern type
	obj, err := s.store.Get(namespace, "index-pattern", dvID)
	if err != nil {
		return "", err
	}
	if title, ok := obj.Attributes["title"].(string); ok {
		return title, nil
	}
	return "", fmt.Errorf("data view %s has no title", dvID)
}

// getSearchableFields queries Elastigo's _field_caps and returns the names of
// text/keyword fields. Used by buildQuery to populate the query_string.fields
// array (Elastigo's query_string does not accept ["*"] as a wildcard).
func (s *Scheduler) getSearchableFields(indexPattern string) ([]string, error) {
	url := fmt.Sprintf("%s/%s/_field_caps?fields=*", s.esURL, indexPattern)
	req, err := http.NewRequest(http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.esClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("field_caps %d: %s", resp.StatusCode, string(b))
	}

	var result struct {
		Fields map[string]map[string]struct {
			Type          string `json:"type"`
			MetadataField bool   `json:"metadata_field"`
		} `json:"fields"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	out := make([]string, 0, len(result.Fields))
	for name, typeMap := range result.Fields {
		for _, info := range typeMap {
			if info.MetadataField {
				continue
			}
			if info.Type == "text" || info.Type == "keyword" {
				out = append(out, name)
				break
			}
		}
	}
	return out, nil
}

func (s *Scheduler) buildQuery(rule *Rule, searchableFields []string) map[string]interface{} {
	must := []interface{}{}
	filter := []interface{}{}

	if rule.Query != "" {
		// Elastigo's query_string only accepts a concrete list of field names.
		// Fall back to "message" if field_caps lookup returned nothing so the
		// query is at least syntactically valid.
		fields := searchableFields
		if len(fields) == 0 {
			fields = []string{"message"}
		}
		must = append(must, map[string]interface{}{
			"query_string": map[string]interface{}{
				"query":  rule.Query,
				"fields": fields,
			},
		})
	}

	if rule.TimeRangeMinutes > 0 {
		from := fmt.Sprintf("now-%dm", rule.TimeRangeMinutes)
		filter = append(filter, map[string]interface{}{
			"range": map[string]interface{}{
				"@timestamp": map[string]interface{}{
					"gte":    from,
					"lte":    "now",
					"format": "strict_date_optional_time||epoch_millis",
				},
			},
		})
	}

	var query map[string]interface{}
	if len(must) == 0 && len(filter) == 0 {
		query = map[string]interface{}{"match_all": map[string]interface{}{}}
	} else {
		query = map[string]interface{}{
			"bool": map[string]interface{}{
				"must":   must,
				"filter": filter,
			},
		}
	}

	return map[string]interface{}{
		"query": query,
		"size":  0, // we only need total count
	}
}

func (s *Scheduler) runSearch(indexPattern string, body map[string]interface{}) (int, error) {
	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_search", s.esURL, indexPattern)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	resp, err := s.esClient.Do(req)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return 0, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var result struct {
		Hits struct {
			Total struct {
				Value int `json:"value"`
			} `json:"total"`
		} `json:"hits"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return 0, err
	}
	return result.Hits.Total.Value, nil
}

func (s *Scheduler) sendWebhook(rule *Rule) error {
	body := rule.WebhookBody
	if body == "" {
		body = `{"rule":"{{name}}","count":{{count}},"threshold":{{threshold}},"comparator":"{{comparator}}"}`
	}
	body = expandTemplate(body, rule)

	req, err := http.NewRequest(http.MethodPost, rule.WebhookURL, strings.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "gibana-alerts/1.0")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("webhook %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func expandTemplate(tpl string, rule *Rule) string {
	replacements := map[string]string{
		"{{name}}":       rule.Name,
		"{{count}}":      fmt.Sprintf("%d", rule.LastHitCount),
		"{{threshold}}":  fmt.Sprintf("%d", rule.Threshold),
		"{{comparator}}": string(rule.Comparator),
		"{{status}}":     rule.LastStatus,
	}
	for k, v := range replacements {
		tpl = strings.ReplaceAll(tpl, k, v)
	}
	return tpl
}

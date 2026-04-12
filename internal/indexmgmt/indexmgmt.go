package indexmgmt

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

type Service struct {
	esURL  string
	client *http.Client
	esUser string
	esPass string
}

func NewService(esURL string, client *http.Client, esUser, esPass string) *Service {
	return &Service{esURL: esURL, client: client, esUser: esUser, esPass: esPass}
}

func (s *Service) do(method, path string, body []byte, acceptJSON bool) (*http.Response, error) {
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequest(method, s.esURL+path, reader)
	if err != nil {
		return nil, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if acceptJSON {
		req.Header.Set("Accept", "application/json")
	}
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	return s.client.Do(req)
}

type IndexSummary struct {
	Name          string `json:"name"`
	Health        string `json:"health"`
	Status        string `json:"status"`
	DocsCount     int    `json:"docs_count"`
	DocsDeleted   int    `json:"docs_deleted"`
	PrimaryShards int    `json:"primary_shards,omitempty"`
	Replicas      int    `json:"replicas,omitempty"`
}

type catRow struct {
	Index       string `json:"index"`
	Health      string `json:"health"`
	Status      string `json:"status"`
	DocsCount   any    `json:"docs.count"`
	DocsDeleted any    `json:"docs.deleted"`
}

func toInt(v any) int {
	switch x := v.(type) {
	case float64:
		return int(x)
	case int:
		return x
	case string:
		var n int
		fmt.Sscanf(x, "%d", &n)
		return n
	}
	return 0
}

func (s *Service) ListIndices() ([]IndexSummary, error) {
	resp, err := s.do(http.MethodGet, "/_cat/indices", nil, true)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(body))
	}

	var rows []catRow
	if err := json.NewDecoder(resp.Body).Decode(&rows); err != nil {
		return nil, fmt.Errorf("parsing _cat/indices response: %w", err)
	}

	out := make([]IndexSummary, 0, len(rows))
	for _, r := range rows {
		if len(r.Index) > 0 && r.Index[0] == '.' {
			continue
		}
		out = append(out, IndexSummary{
			Name:        r.Index,
			Health:      r.Health,
			Status:      r.Status,
			DocsCount:   toInt(r.DocsCount),
			DocsDeleted: toInt(r.DocsDeleted),
		})
	}
	return out, nil
}

type IndexDetail struct {
	Name     string                 `json:"name"`
	Settings map[string]interface{} `json:"settings"`
	Mappings map[string]interface{} `json:"mappings"`
	Aliases  map[string]interface{} `json:"aliases"`
}

func (s *Service) GetIndex(name string) (*IndexDetail, error) {
	resp, err := s.do(http.MethodGet, "/"+name, nil, false)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return nil, fmt.Errorf("index not found: %s", name)
	}
	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(body))
	}

	var result map[string]map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	info, ok := result[name]
	if !ok {
		return nil, fmt.Errorf("unexpected response shape for index %s", name)
	}

	detail := &IndexDetail{Name: name}
	if settings, ok := info["settings"].(map[string]interface{}); ok {
		detail.Settings = settings
	}
	if mappings, ok := info["mappings"].(map[string]interface{}); ok {
		detail.Mappings = mappings
	}
	if aliases, ok := info["aliases"].(map[string]interface{}); ok {
		detail.Aliases = aliases
	}
	return detail, nil
}

type CreateIndexRequest struct {
	Name     string                 `json:"name"`
	Settings map[string]interface{} `json:"settings,omitempty"`
	Mappings map[string]interface{} `json:"mappings,omitempty"`
}

func (s *Service) CreateIndex(req *CreateIndexRequest) error {
	body := map[string]interface{}{}
	if req.Settings != nil {
		body["settings"] = req.Settings
	}
	if req.Mappings != nil {
		body["mappings"] = req.Mappings
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/"+req.Name, data, false)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (s *Service) DeleteIndex(name string) error {
	resp, err := s.do(http.MethodDelete, "/"+name, nil, false)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

type Template struct {
	Name          string                 `json:"name"`
	IndexPatterns []string               `json:"index_patterns"`
	Order         int                    `json:"order,omitempty"`
	Settings      map[string]interface{} `json:"settings,omitempty"`
	Mappings      map[string]interface{} `json:"mappings,omitempty"`
}

// ListTemplates works around Elastigo's lack of a `GET /_template` list endpoint.
// It first fetches /_cat/templates (JSON via Accept header) to discover template
// names, then fetches each one individually via /_template/{name} to get the
// full body (settings + mappings). Real Elasticsearch supports `GET /_template`
// to return all at once; if/when Elastigo adds it, this can be simplified.
func (s *Service) ListTemplates() ([]Template, error) {
	// Step 1: list names via _cat/templates
	resp, err := s.do(http.MethodGet, "/_cat/templates", nil, true)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		if resp.StatusCode == http.StatusNotFound {
			return []Template{}, nil
		}
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var catRows []map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&catRows); err != nil {
		// If _cat/templates returns text/plain instead of JSON, return empty list
		// (consistent with fresh cluster having no templates).
		return []Template{}, nil
	}

	// Step 2: fetch each template by name
	out := make([]Template, 0, len(catRows))
	for _, row := range catRows {
		name, _ := row["name"].(string)
		if name == "" {
			continue
		}
		tpl, err := s.getTemplate(name)
		if err != nil {
			// Skip templates we can't fetch; don't fail the whole list
			continue
		}
		out = append(out, *tpl)
	}
	return out, nil
}

func (s *Service) getTemplate(name string) (*Template, error) {
	resp, err := s.do(http.MethodGet, "/_template/"+name, nil, false)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}

	var result map[string]map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	body, ok := result[name]
	if !ok {
		return nil, fmt.Errorf("template %s missing from response", name)
	}

	tpl := &Template{Name: name}
	if patterns, ok := body["index_patterns"].([]interface{}); ok {
		for _, p := range patterns {
			tpl.IndexPatterns = append(tpl.IndexPatterns, fmt.Sprintf("%v", p))
		}
	}
	if order, ok := body["order"].(float64); ok {
		tpl.Order = int(order)
	}
	if settings, ok := body["settings"].(map[string]interface{}); ok {
		tpl.Settings = settings
	}
	if mappings, ok := body["mappings"].(map[string]interface{}); ok {
		tpl.Mappings = mappings
	}
	return tpl, nil
}

func (s *Service) PutTemplate(tpl *Template) error {
	body := map[string]interface{}{
		"index_patterns": tpl.IndexPatterns,
	}
	if tpl.Order != 0 {
		body["order"] = tpl.Order
	}
	if tpl.Settings != nil {
		body["settings"] = tpl.Settings
	}
	if tpl.Mappings != nil {
		body["mappings"] = tpl.Mappings
	}
	data, _ := json.Marshal(body)
	resp, err := s.do(http.MethodPut, "/_template/"+tpl.Name, data, false)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

func (s *Service) DeleteTemplate(name string) error {
	resp, err := s.do(http.MethodDelete, "/_template/"+name, nil, false)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("ES %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

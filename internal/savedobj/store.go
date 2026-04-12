// internal/savedobj/store.go
package savedobj

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
)

type Store struct {
	esURL      string
	client     *http.Client
	esUser     string
	esPass     string
	index      string
	indexReady bool
}

func NewStore(esURL string, client *http.Client, esUser, esPass string) *Store {
	return &Store{
		esURL:  esURL,
		client: client,
		esUser: esUser,
		esPass: esPass,
		index:  ".kibana",
	}
}

// do sends the request with Basic Auth attached when credentials are configured.
func (s *Store) do(req *http.Request) (*http.Response, error) {
	if s.esUser != "" {
		req.SetBasicAuth(s.esUser, s.esPass)
	}
	return s.client.Do(req)
}

// ensureReady creates the .kibana index with proper mappings on first use.
// Idempotent: if the index already exists, the PUT returns an error which we ignore.
func (s *Store) ensureReady() {
	if s.indexReady {
		return
	}
	s.ensureIndex() // safe to call; ignores errors on already-exists
	s.indexReady = true
}

func (s *Store) docID(namespace, objType, id string) string {
	if namespace == "" || namespace == "default" {
		return objType + ":" + id
	}
	return namespace + ":" + objType + ":" + id
}

func (s *Store) Create(namespace string, obj *SavedObject) (*SavedObject, error) {
	s.ensureReady()
	if obj.ID == "" {
		obj.ID = uuid.New().String()
	}
	obj.UpdatedAt = time.Now().UTC()
	obj.Namespace = namespace

	docID := s.docID(namespace, obj.Type, obj.ID)
	body := map[string]interface{}{
		"type":       obj.Type,
		"namespace":  namespace,
		"attributes": obj.Attributes,
		"references": obj.References,
		"updated_at": obj.UpdatedAt.Format(time.RFC3339),
	}

	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_doc/%s?refresh=wait_for", s.esURL, s.index, docID)
	req, _ := http.NewRequest(http.MethodPut, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		// Auto-create .kibana index and retry
		s.ensureIndex()
		return s.Create(namespace, obj)
	}

	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("ES returned %d: %s", resp.StatusCode, string(body))
	}

	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)

	if seqNo, ok := result["_seq_no"]; ok {
		obj.Version = fmt.Sprintf("%v-%v", seqNo, result["_primary_term"])
	}

	return obj, nil
}

func (s *Store) Get(namespace, objType, id string) (*SavedObject, error) {
	docID := s.docID(namespace, objType, id)
	url := fmt.Sprintf("%s/%s/_doc/%s", s.esURL, s.index, docID)

	req, _ := http.NewRequest(http.MethodGet, url, nil)
	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return nil, fmt.Errorf("saved object not found: %s/%s", objType, id)
	}

	var result struct {
		ID          string                 `json:"_id"`
		Source      map[string]interface{} `json:"_source"`
		Found       bool                   `json:"found"`
		SeqNo       int                    `json:"_seq_no"`
		PrimaryTerm int                    `json:"_primary_term"`
	}
	json.NewDecoder(resp.Body).Decode(&result)

	if !result.Found {
		return nil, fmt.Errorf("saved object not found: %s/%s", objType, id)
	}

	obj := &SavedObject{
		ID:      id,
		Type:    objType,
		Version: fmt.Sprintf("%d-%d", result.SeqNo, result.PrimaryTerm),
	}

	if attrs, ok := result.Source["attributes"].(map[string]interface{}); ok {
		obj.Attributes = attrs
	}
	if refs, ok := result.Source["references"].([]interface{}); ok {
		for _, r := range refs {
			rm, _ := r.(map[string]interface{})
			obj.References = append(obj.References, Reference{
				Type: fmt.Sprintf("%v", rm["type"]),
				ID:   fmt.Sprintf("%v", rm["id"]),
				Name: fmt.Sprintf("%v", rm["name"]),
			})
		}
	}
	if ns, ok := result.Source["namespace"].(string); ok {
		obj.Namespace = ns
	}
	if ts, ok := result.Source["updated_at"].(string); ok {
		obj.UpdatedAt, _ = time.Parse(time.RFC3339, ts)
	}

	return obj, nil
}

func (s *Store) Delete(namespace, objType, id string) error {
	docID := s.docID(namespace, objType, id)
	url := fmt.Sprintf("%s/%s/_doc/%s?refresh=wait_for", s.esURL, s.index, docID)

	req, _ := http.NewRequest(http.MethodDelete, url, nil)
	resp, err := s.do(req)
	if err != nil {
		return fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return fmt.Errorf("saved object not found: %s/%s", objType, id)
	}
	return nil
}

func (s *Store) Update(namespace string, obj *SavedObject) (*SavedObject, error) {
	obj.UpdatedAt = time.Now().UTC()
	docID := s.docID(namespace, obj.Type, obj.ID)

	body := map[string]interface{}{
		"type":       obj.Type,
		"namespace":  namespace,
		"attributes": obj.Attributes,
		"references": obj.References,
		"updated_at": obj.UpdatedAt.Format(time.RFC3339),
	}

	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_doc/%s?refresh=wait_for", s.esURL, s.index, docID)
	req, _ := http.NewRequest(http.MethodPut, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)

	if seqNo, ok := result["_seq_no"]; ok {
		obj.Version = fmt.Sprintf("%v-%v", seqNo, result["_primary_term"])
	}

	return obj, nil
}

func (s *Store) Find(namespace string, opts FindOptions) (*FindResponse, error) {
	s.ensureReady()
	filters := []map[string]interface{}{
		{"term": map[string]interface{}{"namespace": namespace}},
	}
	if opts.Type != "" {
		filters = append(filters, map[string]interface{}{"term": map[string]interface{}{"type": opts.Type}})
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

	page := opts.Page
	if page < 1 {
		page = 1
	}
	perPage := opts.PerPage
	if perPage < 1 {
		perPage = 20
	}

	body := map[string]interface{}{
		"query": map[string]interface{}{"bool": boolQuery},
		"from":  (page - 1) * perPage,
		"size":  perPage,
	}

	data, _ := json.Marshal(body)
	url := fmt.Sprintf("%s/%s/_search", s.esURL, s.index)
	req, _ := http.NewRequest(http.MethodPost, url, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.do(req)
	if err != nil {
		return nil, fmt.Errorf("ES request failed: %w", err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	var esResp struct {
		Hits struct {
			Total struct {
				Value int `json:"value"`
			} `json:"total"`
			Hits []struct {
				ID     string                 `json:"_id"`
				Source map[string]interface{} `json:"_source"`
			} `json:"hits"`
		} `json:"hits"`
	}
	json.Unmarshal(respBody, &esResp)

	result := &FindResponse{
		Total:   esResp.Hits.Total.Value,
		Page:    page,
		PerPage: perPage,
	}

	for _, hit := range esResp.Hits.Hits {
		obj := SavedObject{
			Type: fmt.Sprintf("%v", hit.Source["type"]),
		}
		if attrs, ok := hit.Source["attributes"].(map[string]interface{}); ok {
			obj.Attributes = attrs
		}
		parts := splitDocID(hit.ID)
		obj.ID = parts.id
		result.SavedObjects = append(result.SavedObjects, obj)
	}

	return result, nil
}

type docIDParts struct {
	namespace string
	objType   string
	id        string
}

func splitDocID(docID string) docIDParts {
	parts := strings.Split(docID, ":")
	switch len(parts) {
	case 2:
		return docIDParts{namespace: "default", objType: parts[0], id: parts[1]}
	case 3:
		return docIDParts{namespace: parts[0], objType: parts[1], id: parts[2]}
	default:
		return docIDParts{id: docID}
	}
}

// ensureIndex creates the .kibana index with explicit keyword mappings for
// fields that saved object queries filter on. Elastigo (unlike full Elasticsearch)
// does not auto-create `.keyword` multi-fields for text fields, so `term` filters
// on `type` and `namespace` fail unless those fields are mapped as `keyword` up front.
func (s *Store) ensureIndex() error {
	mapping := map[string]interface{}{
		"settings": map[string]interface{}{
			"number_of_shards":     1,
			"number_of_replicas":   0,
			"auto_expand_replicas": "0-1",
		},
		"mappings": map[string]interface{}{
			"properties": map[string]interface{}{
				"type":       map[string]interface{}{"type": "keyword"},
				"namespace":  map[string]interface{}{"type": "keyword"},
				"updated_at": map[string]interface{}{"type": "date"},
				"references": map[string]interface{}{"type": "keyword"},
			},
		},
	}
	data, _ := json.Marshal(mapping)
	req, _ := http.NewRequest(http.MethodPut, s.esURL+"/"+s.index, bytes.NewReader(data))
	req.Header.Set("Content-Type", "application/json")
	resp, err := s.do(req)
	if err != nil {
		return err
	}
	resp.Body.Close()
	return nil
}

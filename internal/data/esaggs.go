package data

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/odysseythink/gibana/internal/expressions"
)

// aggConfig mirrors the agg config structure passed in the expression arg.
type aggConfig struct {
	ID      string                 `json:"id"`
	Type    string                 `json:"type"`
	Schema  string                 `json:"schema"`
	Enabled bool                   `json:"enabled"`
	Params  map[string]interface{} `json:"params"`
	Label   string                 `json:"label"`
}

// NewEsaggsFunction creates an expression function that runs aggregations
// against Elasticsearch and returns a Datatable.
func NewEsaggsFunction(esURL string, client *http.Client, esUser, esPass string) *expressions.ExpressionFunction {
	return &expressions.ExpressionFunction{
		Name: "esaggs",
		Help: "Runs aggregations against Elasticsearch and returns a Datatable.",
		Type: "datatable",
		Args: map[string]expressions.ArgumentDef{
			"index": {
				Types:    []string{"string"},
				Help:     "Index pattern to search.",
				Required: true,
			},
			"aggs": {
				Types:    []string{"string"},
				Help:     "JSON-encoded aggregation configs.",
				Required: false,
			},
			"query": {
				Types:    []string{"string"},
				Help:     "Optional JSON query DSL.",
				Required: false,
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			index, _ := args["index"].(string)
			if index == "" {
				return nil, fmt.Errorf("esaggs: index argument is required")
			}

			var configs []aggConfig
			if aggsRaw, ok := args["aggs"].(string); ok && aggsRaw != "" {
				if err := json.Unmarshal([]byte(aggsRaw), &configs); err != nil {
					return nil, fmt.Errorf("esaggs: failed to parse aggs: %w", err)
				}
			}

			// Build the ES request body.
			body := map[string]interface{}{
				"size": 0,
			}

			if len(configs) > 0 {
				body["aggs"] = buildAggsDSL(configs)
			}

			if queryRaw, ok := args["query"].(string); ok && queryRaw != "" {
				var q interface{}
				if err := json.Unmarshal([]byte(queryRaw), &q); err != nil {
					return nil, fmt.Errorf("esaggs: failed to parse query: %w", err)
				}
				body["query"] = q
			}

			respBytes, err := esSearch(esURL, client, esUser, esPass, index, body)
			if err != nil {
				return nil, fmt.Errorf("esaggs: ES search failed: %w", err)
			}

			var esResp struct {
				Aggregations map[string]json.RawMessage `json:"aggregations"`
			}
			if err := json.Unmarshal(respBytes, &esResp); err != nil {
				return nil, fmt.Errorf("esaggs: failed to decode ES response: %w", err)
			}

			dt := tabifyResponse(configs, esResp.Aggregations)
			return dt, nil
		},
	}
}

// buildAggsDSL converts aggConfigs into the ES aggregations DSL.
// Bucket aggs nest metric aggs inside them.
func buildAggsDSL(configs []aggConfig) map[string]interface{} {
	var buckets []aggConfig
	var metrics []aggConfig

	for _, c := range configs {
		if !c.Enabled && c.Schema != "" {
			// still include disabled aggs for schema resolution
		}
		switch c.Schema {
		case "bucket", "segment", "group", "split":
			buckets = append(buckets, c)
		default:
			metrics = append(metrics, c)
		}
	}

	buildMetricsDSL := func() map[string]interface{} {
		aggs := make(map[string]interface{})
		for _, m := range metrics {
			if m.Type == "count" {
				// count uses doc_count, no DSL needed — skip
				continue
			}
			params := m.Params
			if params == nil {
				params = map[string]interface{}{}
			}
			aggs[m.ID] = map[string]interface{}{
				m.Type: params,
			}
		}
		return aggs
	}

	// Build nested bucket aggs, innermost contains metrics.
	var buildBuckets func(idx int) map[string]interface{}
	buildBuckets = func(idx int) map[string]interface{} {
		if idx >= len(buckets) {
			return buildMetricsDSL()
		}
		b := buckets[idx]
		params := b.Params
		if params == nil {
			params = map[string]interface{}{}
		}
		inner := buildBuckets(idx + 1)
		aggDef := map[string]interface{}{
			b.Type: params,
		}
		if len(inner) > 0 {
			aggDef["aggs"] = inner
		}
		return map[string]interface{}{
			b.ID: aggDef,
		}
	}

	if len(buckets) > 0 {
		return buildBuckets(0)
	}
	return buildMetricsDSL()
}

// esSearch executes a POST /{index}/_search against Elasticsearch.
func esSearch(esURL string, client *http.Client, user, pass, index string, body interface{}) ([]byte, error) {
	bodyBytes, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}

	url := fmt.Sprintf("%s/%s/_search", esURL, index)
	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if user != "" {
		req.SetBasicAuth(user, pass)
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	data, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("ES returned %d: %s", resp.StatusCode, string(data))
	}
	return data, nil
}

// tabifyResponse converts ES aggregation response into a Datatable.
func tabifyResponse(configs []aggConfig, aggs map[string]json.RawMessage) *expressions.Datatable {
	dt := &expressions.Datatable{
		Meta: &expressions.DatatableMeta{Type: "esaggs", Source: "esaggs"},
	}

	if len(aggs) == 0 {
		return dt
	}

	// Build a map from aggID -> aggConfig for quick lookup.
	configByID := make(map[string]aggConfig, len(configs))
	for _, c := range configs {
		configByID[c.ID] = c
	}

	// Collect bucket and metric configs in order.
	var buckets []aggConfig
	var metrics []aggConfig
	for _, c := range configs {
		switch c.Schema {
		case "bucket", "segment", "group", "split":
			buckets = append(buckets, c)
		default:
			metrics = append(metrics, c)
		}
	}

	// Add columns for each bucket.
	for _, b := range buckets {
		label := b.Label
		if label == "" {
			label = b.ID
		}
		dt.Columns = append(dt.Columns, expressions.DatatableColumn{
			ID:   b.ID,
			Name: label,
			Meta: expressions.ColumnMeta{Type: "string", Source: "esaggs"},
		})
	}
	// Add columns for each metric.
	for _, m := range metrics {
		label := m.Label
		if label == "" {
			if m.Type == "count" {
				label = "Count"
			} else {
				label = m.ID
			}
		}
		colType := "number"
		dt.Columns = append(dt.Columns, expressions.DatatableColumn{
			ID:   m.ID,
			Name: label,
			Meta: expressions.ColumnMeta{Type: colType, Source: "esaggs"},
		})
	}

	if len(buckets) == 0 {
		// No buckets: single row of metric values from top-level aggs.
		row := expressions.DatatableRow{}
		for _, m := range metrics {
			if m.Type == "count" {
				// doc_count not available without bucket context — use 0.
				row[m.ID] = float64(0)
				continue
			}
			raw, ok := aggs[m.ID]
			if !ok {
				row[m.ID] = nil
				continue
			}
			var val struct {
				Value float64 `json:"value"`
			}
			if err := json.Unmarshal(raw, &val); err == nil {
				row[m.ID] = val.Value
			}
		}
		dt.Rows = append(dt.Rows, row)
		return dt
	}

	// Process the outermost bucket agg recursively.
	if len(buckets) > 0 {
		firstBucket := buckets[0]
		raw, ok := aggs[firstBucket.ID]
		if !ok {
			return dt
		}
		var bucketAgg struct {
			Buckets []json.RawMessage `json:"buckets"`
		}
		if err := json.Unmarshal(raw, &bucketAgg); err != nil {
			return dt
		}
		for _, bucketRaw := range bucketAgg.Buckets {
			rows := flattenBucket(bucketRaw, buckets, 0, metrics, expressions.DatatableRow{})
			dt.Rows = append(dt.Rows, rows...)
		}
	}

	return dt
}

// flattenBucket recursively flattens nested bucket aggregations into rows.
func flattenBucket(
	bucketRaw json.RawMessage,
	buckets []aggConfig,
	depth int,
	metrics []aggConfig,
	prefix expressions.DatatableRow,
) []expressions.DatatableRow {
	// Decode key and doc_count.
	var generic map[string]json.RawMessage
	if err := json.Unmarshal(bucketRaw, &generic); err != nil {
		return nil
	}

	row := make(expressions.DatatableRow, len(prefix))
	for k, v := range prefix {
		row[k] = v
	}

	// Extract the bucket key.
	bucket := buckets[depth]
	if keyRaw, ok := generic["key"]; ok {
		var key interface{}
		if err := json.Unmarshal(keyRaw, &key); err == nil {
			row[bucket.ID] = key
		}
	}

	docCount := float64(0)
	if dcRaw, ok := generic["doc_count"]; ok {
		var dc float64
		if err := json.Unmarshal(dcRaw, &dc); err == nil {
			docCount = dc
		}
	}

	// If there are deeper buckets, recurse.
	if depth+1 < len(buckets) {
		next := buckets[depth+1]
		innerRaw, ok := generic[next.ID]
		if !ok {
			return nil
		}
		var innerAgg struct {
			Buckets []json.RawMessage `json:"buckets"`
		}
		if err := json.Unmarshal(innerRaw, &innerAgg); err != nil {
			return nil
		}
		var rows []expressions.DatatableRow
		for _, ib := range innerAgg.Buckets {
			rows = append(rows, flattenBucket(ib, buckets, depth+1, metrics, row)...)
		}
		return rows
	}

	// Leaf bucket: collect metric values.
	for _, m := range metrics {
		if m.Type == "count" {
			row[m.ID] = docCount
			continue
		}
		metricRaw, ok := generic[m.ID]
		if !ok {
			row[m.ID] = nil
			continue
		}
		var val struct {
			Value float64 `json:"value"`
		}
		if err := json.Unmarshal(metricRaw, &val); err == nil {
			row[m.ID] = val.Value
		}
	}

	return []expressions.DatatableRow{row}
}

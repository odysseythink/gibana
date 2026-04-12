package data

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"sort"

	"github.com/odysseythink/gibana/internal/expressions"
)

const defaultDocSize = 500

// NewEsdocsFunction creates an expression function that fetches documents from
// Elasticsearch and returns them as a Datatable. Columns are discovered from
// the _source fields of returned hits.
func NewEsdocsFunction(esURL string, client *http.Client, esUser, esPass string) *expressions.ExpressionFunction {
	return &expressions.ExpressionFunction{
		Name: "esdocs",
		Help: "Fetches documents from Elasticsearch and returns a Datatable.",
		Type: "datatable",
		Args: map[string]expressions.ArgumentDef{
			"index": {
				Types:    []string{"string"},
				Help:     "Index pattern to search.",
				Required: true,
			},
			"query": {
				Types:    []string{"string"},
				Help:     "Optional JSON query DSL.",
				Required: false,
			},
			"size": {
				Types:    []string{"number"},
				Help:     "Maximum number of documents to return (default 500).",
				Required: false,
				Default:  float64(defaultDocSize),
			},
			"sort": {
				Types:    []string{"string"},
				Help:     "Optional JSON sort array.",
				Required: false,
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			index, _ := args["index"].(string)
			if index == "" {
				return nil, fmt.Errorf("esdocs: index argument is required")
			}

			size := defaultDocSize
			if sizeVal, ok := args["size"].(float64); ok && sizeVal > 0 {
				size = int(sizeVal)
			}

			body := map[string]interface{}{
				"size": size,
			}

			if queryRaw, ok := args["query"].(string); ok && queryRaw != "" {
				var q interface{}
				if err := json.Unmarshal([]byte(queryRaw), &q); err != nil {
					return nil, fmt.Errorf("esdocs: failed to parse query: %w", err)
				}
				body["query"] = q
			}

			if sortRaw, ok := args["sort"].(string); ok && sortRaw != "" {
				var s interface{}
				if err := json.Unmarshal([]byte(sortRaw), &s); err != nil {
					return nil, fmt.Errorf("esdocs: failed to parse sort: %w", err)
				}
				body["sort"] = s
			}

			respBytes, err := esSearch(esURL, client, esUser, esPass, index, body)
			if err != nil {
				return nil, fmt.Errorf("esdocs: ES search failed: %w", err)
			}

			return parseDocsResponse(respBytes, index)
		},
	}
}

// parseDocsResponse converts a raw ES hits response into a Datatable.
func parseDocsResponse(respBytes []byte, index string) (*expressions.Datatable, error) {
	var esResp struct {
		Hits struct {
			Hits []struct {
				ID     string                 `json:"_id"`
				Source map[string]interface{} `json:"_source"`
			} `json:"hits"`
		} `json:"hits"`
	}
	if err := json.Unmarshal(respBytes, &esResp); err != nil {
		return nil, fmt.Errorf("esdocs: failed to decode ES response: %w", err)
	}

	// Discover all field names across hits (ordered).
	fieldSet := make(map[string]bool)
	for _, hit := range esResp.Hits.Hits {
		for k := range hit.Source {
			fieldSet[k] = true
		}
	}
	// Always include _id.
	fieldSet["_id"] = true

	fields := make([]string, 0, len(fieldSet))
	for f := range fieldSet {
		fields = append(fields, f)
	}
	sort.Strings(fields)

	dt := &expressions.Datatable{
		Meta: &expressions.DatatableMeta{Type: "esdocs", Source: "esdocs"},
	}

	// Build columns.
	for _, f := range fields {
		colType := "string"
		if f == "_id" {
			colType = "string"
		}
		dt.Columns = append(dt.Columns, expressions.DatatableColumn{
			ID:   f,
			Name: f,
			Meta: expressions.ColumnMeta{
				Type:  colType,
				Field: f,
				Index: index,
			},
		})
	}

	// Build rows.
	for _, hit := range esResp.Hits.Hits {
		row := make(expressions.DatatableRow, len(fields))
		row["_id"] = hit.ID
		for k, v := range hit.Source {
			row[k] = v
		}
		dt.Rows = append(dt.Rows, row)
	}

	return dt, nil
}

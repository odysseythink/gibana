package functions

import (
	"context"
	"errors"

	"github.com/odysseythink/gibana/internal/expressions"
)

// RegisterTableFunctions registers "createTable" and "mapColumn" into reg.
func RegisterTableFunctions(reg *expressions.FunctionRegistry) {
	reg.Register(&expressions.ExpressionFunction{
		Name:       "createTable",
		Help:       "Creates and returns an empty Datatable.",
		InputTypes: nil,
		Type:       "datatable",
		Args:       map[string]expressions.ArgumentDef{},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			return &expressions.Datatable{
				Columns: []expressions.DatatableColumn{},
				Rows:    []expressions.DatatableRow{},
			}, nil
		},
	})

	reg.Register(&expressions.ExpressionFunction{
		Name:       "mapColumn",
		Help:       "Adds a column to an existing Datatable if the column does not already exist.",
		InputTypes: []string{"datatable"},
		Type:       "datatable",
		Args: map[string]expressions.ArgumentDef{
			"id": {
				Types:    []string{"string"},
				Help:     "The column ID.",
				Required: true,
			},
			"name": {
				Types:    []string{"string"},
				Help:     "The column display name.",
				Required: false,
			},
			"type": {
				Types:    []string{"string"},
				Help:     "The column type (e.g. \"string\", \"number\", \"date\").",
				Required: false,
				Default:  "string",
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			dt, ok := input.(*expressions.Datatable)
			if !ok {
				return nil, errors.New("mapColumn: input must be a Datatable")
			}

			id, ok := args["id"].(string)
			if !ok || id == "" {
				return nil, errors.New("mapColumn: id argument must be a non-empty string")
			}

			// Return unchanged if column already exists.
			if dt.GetColumn(id) != nil {
				return dt, nil
			}

			name := id
			if n, ok := args["name"].(string); ok && n != "" {
				name = n
			}

			colType := "string"
			if t, ok := args["type"].(string); ok && t != "" {
				colType = t
			}

			dt.Columns = append(dt.Columns, expressions.DatatableColumn{
				ID:   id,
				Name: name,
				Meta: expressions.ColumnMeta{Type: colType},
			})
			return dt, nil
		},
	})
}

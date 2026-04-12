package expressions

// ExprValue is the interface all expression values implement.
type ExprValue interface {
	ExprType() string
}

// Datatable is the primary data structure passed between expression functions.
type Datatable struct {
	Columns []DatatableColumn `json:"columns"`
	Rows    []DatatableRow    `json:"rows"`
	Meta    *DatatableMeta    `json:"meta,omitempty"`
}

// ExprType implements ExprValue.
func (d *Datatable) ExprType() string { return "datatable" }

// GetColumn returns the column with the given ID, or nil if not found.
func (d *Datatable) GetColumn(id string) *DatatableColumn {
	for i := range d.Columns {
		if d.Columns[i].ID == id {
			return &d.Columns[i]
		}
	}
	return nil
}

// DatatableColumn describes a single column in a Datatable.
type DatatableColumn struct {
	ID   string     `json:"id"`
	Name string     `json:"name"`
	Meta ColumnMeta `json:"meta"`
}

// ColumnMeta holds type and source metadata for a column.
type ColumnMeta struct {
	Type   string                 `json:"type"`             // "string", "number", "date", "boolean"
	Field  string                 `json:"field,omitempty"`
	Index  string                 `json:"index,omitempty"`
	ESType string                 `json:"esType,omitempty"`
	Params map[string]interface{} `json:"params,omitempty"`
	Source string                 `json:"source,omitempty"`
}

// DatatableRow is a single row of values keyed by column ID.
type DatatableRow map[string]interface{}

// DatatableMeta carries optional metadata about a Datatable.
type DatatableMeta struct {
	Type       string                 `json:"type,omitempty"`
	Source     string                 `json:"source,omitempty"`
	Statistics map[string]interface{} `json:"statistics,omitempty"`
}

// ExpressionValueRender carries render instructions for the frontend.
type ExpressionValueRender struct {
	As    string      `json:"as"`    // renderer ID
	Value interface{} `json:"value"` // data for renderer
}

// ExprType implements ExprValue.
func (r *ExpressionValueRender) ExprType() string { return "render" }

// ExpressionValueFilter represents a filter value.
type ExpressionValueFilter struct {
	FilterType string                  `json:"filterType"`
	And        []ExpressionValueFilter `json:"and,omitempty"`
	Value      string                  `json:"value,omitempty"`
	Column     string                  `json:"column,omitempty"`
	Query      interface{}             `json:"query,omitempty"`
}

// ExprType implements ExprValue.
func (f *ExpressionValueFilter) ExprType() string { return "filter" }

// ExpressionValueError wraps an error as an expression value.
type ExpressionValueError struct {
	Message string `json:"message"`
	Name    string `json:"name,omitempty"`
}

// ExprType implements ExprValue.
func (e *ExpressionValueError) ExprType() string { return "error" }

// Error implements the error interface.
func (e *ExpressionValueError) Error() string { return e.Message }

// ExprString is a primitive string expression value.
type ExprString string

// ExprType implements ExprValue.
func (s ExprString) ExprType() string { return "string" }

// ExprNumber is a primitive numeric expression value.
type ExprNumber float64

// ExprType implements ExprValue.
func (n ExprNumber) ExprType() string { return "number" }

// ExprBoolean is a primitive boolean expression value.
type ExprBoolean bool

// ExprType implements ExprValue.
func (b ExprBoolean) ExprType() string { return "boolean" }

// ExprNull represents the null expression value.
type ExprNull struct{}

// ExprType implements ExprValue.
func (n ExprNull) ExprType() string { return "null" }

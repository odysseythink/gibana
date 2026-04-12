// internal/savedobj/serialization_test.go
package savedobj

import (
	"bytes"
	"strings"
	"testing"
)

func TestExportImportRoundTrip(t *testing.T) {
	objects := []SavedObject{
		{ID: "1", Type: "index-pattern", Attributes: map[string]interface{}{"title": "filebeat-*"}},
		{ID: "2", Type: "config", Attributes: map[string]interface{}{"theme:darkMode": false}},
	}

	var buf bytes.Buffer
	if err := ExportNDJSON(objects, &buf); err != nil {
		t.Fatalf("export error: %v", err)
	}

	imported, errors := ImportNDJSON(&buf)
	if len(errors) > 0 {
		t.Errorf("unexpected import errors: %v", errors)
	}
	if len(imported) != 2 {
		t.Fatalf("expected 2 objects, got %d", len(imported))
	}
	if imported[0].Attributes["title"] != "filebeat-*" {
		t.Errorf("unexpected title: %v", imported[0].Attributes["title"])
	}
}

func TestImportMalformedLine(t *testing.T) {
	input := `{"id":"1","type":"config","attributes":{"key":"val"}}
{not valid json}
{"id":"2","type":"config","attributes":{"key2":"val2"}}`

	imported, errors := ImportNDJSON(strings.NewReader(input))
	if len(imported) != 2 {
		t.Errorf("expected 2 valid objects, got %d", len(imported))
	}
	if len(errors) != 1 {
		t.Errorf("expected 1 error, got %d", len(errors))
	}
}

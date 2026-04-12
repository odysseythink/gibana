// internal/savedobj/serialization.go
package savedobj

import (
	"bufio"
	"encoding/json"
	"io"
	"strings"
)

func ExportNDJSON(objects []SavedObject, w io.Writer) error {
	encoder := json.NewEncoder(w)
	for _, obj := range objects {
		if err := encoder.Encode(obj); err != nil {
			return err
		}
	}
	return nil
}

func ImportNDJSON(r io.Reader) ([]SavedObject, []ImportError) {
	var objects []SavedObject
	var errors []ImportError

	scanner := bufio.NewScanner(r)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}

		var obj SavedObject
		if err := json.Unmarshal([]byte(line), &obj); err != nil {
			errors = append(errors, ImportError{
				ID:   "",
				Type: "",
				Error: struct {
					Message string `json:"message"`
				}{Message: err.Error()},
			})
			continue
		}
		objects = append(objects, obj)
	}

	return objects, errors
}

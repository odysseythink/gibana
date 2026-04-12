package functions

import (
	"context"
	"log"

	"github.com/odysseythink/gibana/internal/expressions"
)

// RegisterAll registers all built-in expression functions into reg.
func RegisterAll(reg *expressions.FunctionRegistry) {
	RegisterCoreFunctions(reg)
	RegisterMathFunctions(reg)
	RegisterVarFunctions(reg)
	RegisterTableFunctions(reg)
}

// RegisterCoreFunctions registers the "clog" and "font" core functions into reg.
func RegisterCoreFunctions(reg *expressions.FunctionRegistry) {
	// clog: console.log passthrough — logs the input value and returns it unchanged.
	reg.Register(&expressions.ExpressionFunction{
		Name: "clog",
		Help: "Logs the current pipeline value and passes it through unchanged.",
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			log.Printf("[clog] %v", input)
			return input, nil
		},
	})

	// font: creates a style specification map from font arguments.
	reg.Register(&expressions.ExpressionFunction{
		Name: "font",
		Help: "Creates a font/style specification from the supplied arguments.",
		Type: "style",
		Args: map[string]expressions.ArgumentDef{
			"size": {
				Types:   []string{"number"},
				Help:    "Font size in points.",
				Default: 14,
			},
			"family": {
				Types:   []string{"string"},
				Help:    "CSS font-family string.",
				Default: "sans-serif",
			},
			"color": {
				Types:   []string{"string"},
				Help:    "CSS color string.",
				Default: "#000",
			},
			"weight": {
				Types:   []string{"string"},
				Help:    "CSS font-weight (e.g. \"normal\", \"bold\").",
				Default: "normal",
			},
			"italic": {
				Types:   []string{"boolean"},
				Help:    "Whether to render the text in italics.",
				Default: false,
			},
			"underline": {
				Types:   []string{"boolean"},
				Help:    "Whether to underline the text.",
				Default: false,
			},
			"align": {
				Types:   []string{"string"},
				Help:    "Text alignment (\"left\", \"center\", \"right\").",
				Default: "left",
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			spec := map[string]interface{}{
				"spec": map[string]interface{}{
					"fontSize":      getOrDefault(args, "size", 14),
					"fontFamily":    getOrDefault(args, "family", "sans-serif"),
					"color":         getOrDefault(args, "color", "#000"),
					"fontWeight":    getOrDefault(args, "weight", "normal"),
					"fontStyle":     boolToFontStyle(args["italic"]),
					"textDecoration": boolToTextDecoration(args["underline"]),
					"textAlign":     getOrDefault(args, "align", "left"),
				},
				"css":  "",
				"type": "style",
			}
			return spec, nil
		},
	})
}

// getOrDefault returns args[key] if present and non-nil, otherwise defaultVal.
func getOrDefault(args map[string]interface{}, key string, defaultVal interface{}) interface{} {
	if v, ok := args[key]; ok && v != nil {
		return v
	}
	return defaultVal
}

func boolToFontStyle(v interface{}) string {
	if b, ok := v.(bool); ok && b {
		return "italic"
	}
	return "normal"
}

func boolToTextDecoration(v interface{}) string {
	if b, ok := v.(bool); ok && b {
		return "underline"
	}
	return "none"
}

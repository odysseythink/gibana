package embeddable

// PanelState represents a dashboard panel's serialized state.
type PanelState struct {
	Type             string                 `json:"type"`
	PanelRefName     string                 `json:"panelRefName,omitempty"`
	PanelIndex       string                 `json:"panelIndex"`
	EmbeddableConfig map[string]interface{} `json:"embeddableConfig,omitempty"`
	GridData         GridData               `json:"gridData"`
	Title            string                 `json:"title,omitempty"`
	Version          string                 `json:"version,omitempty"`
}

// GridData represents a panel's position and size on the dashboard grid.
type GridData struct {
	X int    `json:"x"`
	Y int    `json:"y"`
	W int    `json:"w"`
	H int    `json:"h"`
	I string `json:"i"` // panel ID
}

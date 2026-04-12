package spaces

import (
	"fmt"

	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spacectx"
)

// DefaultSpaceID is re-exported from spacectx for API simplicity.
const DefaultSpaceID = spacectx.DefaultSpaceID

type Space struct {
	ID               string   `json:"id"`
	Name             string   `json:"name"`
	Description      string   `json:"description,omitempty"`
	Color            string   `json:"color,omitempty"`
	Initials         string   `json:"initials,omitempty"`
	DisabledFeatures []string `json:"disabledFeatures,omitempty"`
}

type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

// EnsureDefault creates the default space if it doesn't exist yet.
func (s *Service) EnsureDefault() error {
	_, err := s.Get(DefaultSpaceID)
	if err == nil {
		return nil
	}
	// Spaces live in a global namespace ("") so they're visible from every space context.
	_, err = s.store.Create("", &savedobj.SavedObject{
		ID:   DefaultSpaceID,
		Type: "space",
		Attributes: map[string]interface{}{
			"name":        "Default",
			"description": "This is your default space.",
			"color":       "#00BFB3",
			"initials":    "D",
		},
	})
	return err
}

func (s *Service) List() ([]Space, error) {
	result, err := s.store.Find("", savedobj.FindOptions{Type: "space", PerPage: 1000})
	if err != nil {
		return nil, err
	}
	out := make([]Space, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		out = append(out, objToSpace(&obj))
	}
	return out, nil
}

func (s *Service) Get(id string) (*Space, error) {
	obj, err := s.store.Get("", "space", id)
	if err != nil {
		return nil, fmt.Errorf("space not found: %s", id)
	}
	sp := objToSpace(obj)
	return &sp, nil
}

func (s *Service) Create(sp *Space) (*Space, error) {
	if sp.ID == "" {
		return nil, fmt.Errorf("space id is required")
	}
	obj := &savedobj.SavedObject{
		ID:   sp.ID,
		Type: "space",
		Attributes: map[string]interface{}{
			"name":             sp.Name,
			"description":      sp.Description,
			"color":            sp.Color,
			"initials":         sp.Initials,
			"disabledFeatures": sp.DisabledFeatures,
		},
	}
	_, err := s.store.Create("", obj)
	if err != nil {
		return nil, err
	}
	return sp, nil
}

func (s *Service) Update(sp *Space) (*Space, error) {
	obj := &savedobj.SavedObject{
		ID:   sp.ID,
		Type: "space",
		Attributes: map[string]interface{}{
			"name":             sp.Name,
			"description":      sp.Description,
			"color":            sp.Color,
			"initials":         sp.Initials,
			"disabledFeatures": sp.DisabledFeatures,
		},
	}
	_, err := s.store.Update("", obj)
	if err != nil {
		return nil, err
	}
	return sp, nil
}

func (s *Service) Delete(id string) error {
	if id == DefaultSpaceID {
		return fmt.Errorf("cannot delete the default space")
	}
	return s.store.Delete("", "space", id)
}

func objToSpace(obj *savedobj.SavedObject) Space {
	sp := Space{ID: obj.ID}
	if obj.Attributes == nil {
		return sp
	}
	if v, ok := obj.Attributes["name"]; ok {
		sp.Name = fmt.Sprintf("%v", v)
	}
	if v, ok := obj.Attributes["description"]; ok {
		sp.Description = fmt.Sprintf("%v", v)
	}
	if v, ok := obj.Attributes["color"]; ok {
		sp.Color = fmt.Sprintf("%v", v)
	}
	if v, ok := obj.Attributes["initials"]; ok {
		sp.Initials = fmt.Sprintf("%v", v)
	}
	if v, ok := obj.Attributes["disabledFeatures"].([]interface{}); ok {
		for _, f := range v {
			sp.DisabledFeatures = append(sp.DisabledFeatures, fmt.Sprintf("%v", f))
		}
	}
	return sp
}

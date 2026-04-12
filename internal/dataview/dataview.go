// internal/dataview/dataview.go
package dataview

import (
	"fmt"

	"github.com/odysseythink/gibana/internal/savedobj"
)

type DataView struct {
	ID            string   `json:"id,omitempty"`
	Title         string   `json:"title"`
	Name          string   `json:"name,omitempty"`
	TimeFieldName string   `json:"timeFieldName,omitempty"`
	SourceFilters []string `json:"sourceFilters,omitempty"`
}

type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

func (s *Service) Create(namespace string, dv *DataView) (*DataView, error) {
	obj := &savedobj.SavedObject{
		Type: "index-pattern",
		Attributes: map[string]interface{}{
			"title":         dv.Title,
			"name":          dv.Name,
			"timeFieldName": dv.TimeFieldName,
		},
	}

	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	dv.ID = created.ID
	return dv, nil
}

func (s *Service) Get(namespace, id string) (*DataView, error) {
	obj, err := s.store.Get(namespace, "index-pattern", id)
	if err != nil {
		return nil, err
	}
	return objToDataView(obj), nil
}

func (s *Service) List(namespace string) ([]DataView, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "index-pattern", PerPage: 1000})
	if err != nil {
		return nil, err
	}
	var views []DataView
	for _, obj := range result.SavedObjects {
		views = append(views, *objToDataView(&obj))
	}
	return views, nil
}

func (s *Service) Update(namespace string, dv *DataView) (*DataView, error) {
	obj := &savedobj.SavedObject{
		ID:   dv.ID,
		Type: "index-pattern",
		Attributes: map[string]interface{}{
			"title":         dv.Title,
			"name":          dv.Name,
			"timeFieldName": dv.TimeFieldName,
		},
	}

	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return dv, nil
}

func (s *Service) Delete(namespace, id string) error {
	return s.store.Delete(namespace, "index-pattern", id)
}

func objToDataView(obj *savedobj.SavedObject) *DataView {
	dv := &DataView{ID: obj.ID}
	if obj.Attributes != nil {
		if title, ok := obj.Attributes["title"]; ok {
			dv.Title = fmt.Sprintf("%v", title)
		}
		if name, ok := obj.Attributes["name"]; ok {
			dv.Name = fmt.Sprintf("%v", name)
		}
		if tf, ok := obj.Attributes["timeFieldName"]; ok {
			dv.TimeFieldName = fmt.Sprintf("%v", tf)
		}
	}
	return dv
}

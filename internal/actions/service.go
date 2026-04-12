// internal/actions/service.go
package actions

import (
	"fmt"
	"sync"

	"github.com/odysseythink/gibana/internal/savedobj"
)

// Registry holds all registered action types.
type Registry struct {
	mu    sync.RWMutex
	types map[string]*ActionType
}

var globalRegistry = &Registry{types: make(map[string]*ActionType)}

// RegisterType adds an action type to the global registry.
func RegisterType(at *ActionType) {
	globalRegistry.mu.Lock()
	defer globalRegistry.mu.Unlock()
	globalRegistry.types[at.ID] = at
}

// GetType returns the action type for the given ID, or an error.
func GetType(id string) (*ActionType, error) {
	globalRegistry.mu.RLock()
	defer globalRegistry.mu.RUnlock()
	at, ok := globalRegistry.types[id]
	if !ok {
		return nil, fmt.Errorf("unknown action type: %s", id)
	}
	return at, nil
}

// ListTypes returns all registered action types.
func ListTypes() []*ActionType {
	globalRegistry.mu.RLock()
	defer globalRegistry.mu.RUnlock()
	types := make([]*ActionType, 0, len(globalRegistry.types))
	for _, at := range globalRegistry.types {
		types = append(types, at)
	}
	return types
}

// Service manages action instance CRUD and execution.
type Service struct {
	store *savedobj.Store
}

func NewService(store *savedobj.Store) *Service {
	return &Service{store: store}
}

func (s *Service) List(namespace string) ([]ActionInstance, error) {
	result, err := s.store.Find(namespace, savedobj.FindOptions{Type: "action", PerPage: 500})
	if err != nil {
		return nil, err
	}
	instances := make([]ActionInstance, 0, len(result.SavedObjects))
	for _, obj := range result.SavedObjects {
		instances = append(instances, attrsToInstance(obj.ID, obj.Attributes))
	}
	return instances, nil
}

func (s *Service) Get(namespace, id string) (*ActionInstance, error) {
	obj, err := s.store.Get(namespace, "action", id)
	if err != nil {
		return nil, err
	}
	inst := attrsToInstance(obj.ID, obj.Attributes)
	return &inst, nil
}

func (s *Service) Create(namespace string, inst *ActionInstance) (*ActionInstance, error) {
	if inst.ActionTypeID == "" {
		return nil, fmt.Errorf("actionTypeId is required")
	}
	if _, err := GetType(inst.ActionTypeID); err != nil {
		return nil, err
	}
	obj := &savedobj.SavedObject{
		ID:         inst.ID,
		Type:       "action",
		Attributes: instanceToAttrs(inst),
	}
	created, err := s.store.Create(namespace, obj)
	if err != nil {
		return nil, err
	}
	inst.ID = created.ID
	return inst, nil
}

func (s *Service) Update(namespace string, inst *ActionInstance) (*ActionInstance, error) {
	obj := &savedobj.SavedObject{
		ID:         inst.ID,
		Type:       "action",
		Attributes: instanceToAttrs(inst),
	}
	_, err := s.store.Update(namespace, obj)
	if err != nil {
		return nil, err
	}
	return inst, nil
}

func (s *Service) Delete(namespace, id string) error {
	return s.store.Delete(namespace, "action", id)
}

// Execute runs the action type executor for the given connector.
func (s *Service) Execute(namespace, id string, params map[string]interface{}) (*ExecuteResult, error) {
	obj, err := s.store.Get(namespace, "action", id)
	if err != nil {
		return nil, err
	}
	inst := attrsToInstance(obj.ID, obj.Attributes)

	at, err := GetType(inst.ActionTypeID)
	if err != nil {
		return &ExecuteResult{ActionID: id, Status: "error", Message: err.Error()}, nil
	}

	// Extract secrets from stored attributes (never sent to client)
	secrets := make(map[string]interface{})
	if raw, ok := obj.Attributes["secrets"]; ok {
		if m, ok := raw.(map[string]interface{}); ok {
			secrets = m
		}
	}

	data, execErr := at.Execute(inst.Config, secrets, params)
	if execErr != nil {
		return &ExecuteResult{ActionID: id, Status: "error", Message: execErr.Error()}, nil
	}
	return &ExecuteResult{ActionID: id, Status: "ok", Data: data}, nil
}

func instanceToAttrs(inst *ActionInstance) map[string]interface{} {
	attrs := map[string]interface{}{
		"name":         inst.Name,
		"actionTypeId": inst.ActionTypeID,
	}
	if inst.Config != nil {
		attrs["config"] = inst.Config
	}
	return attrs
}

func instanceToAttrsWithSecrets(inst *ActionInstance, secrets map[string]interface{}) map[string]interface{} {
	attrs := instanceToAttrs(inst)
	if secrets != nil {
		attrs["secrets"] = secrets
	}
	return attrs
}

func attrsToInstance(id string, attrs map[string]interface{}) ActionInstance {
	inst := ActionInstance{ID: id}
	if v, ok := attrs["name"].(string); ok {
		inst.Name = v
	}
	if v, ok := attrs["actionTypeId"].(string); ok {
		inst.ActionTypeID = v
	}
	if v, ok := attrs["config"].(map[string]interface{}); ok {
		inst.Config = v
	}
	return inst
}

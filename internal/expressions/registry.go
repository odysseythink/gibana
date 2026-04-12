package expressions

import (
	"fmt"
	"sort"
	"sync"
)

// FunctionRegistry is a thread-safe store of named ExpressionFunctions.
type FunctionRegistry struct {
	mu  sync.RWMutex
	fns map[string]*ExpressionFunction
}

// NewFunctionRegistry returns an empty FunctionRegistry.
func NewFunctionRegistry() *FunctionRegistry {
	return &FunctionRegistry{
		fns: make(map[string]*ExpressionFunction),
	}
}

// Register adds fn to the registry. It panics if a function with the same name
// has already been registered.
func (r *FunctionRegistry) Register(fn *ExpressionFunction) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, exists := r.fns[fn.Name]; exists {
		panic(fmt.Sprintf("expressions: function %q already registered", fn.Name))
	}
	r.fns[fn.Name] = fn
}

// Get looks up a function by name. The second return value is false when no
// function with that name exists.
func (r *FunctionRegistry) Get(name string) (*ExpressionFunction, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	fn, ok := r.fns[name]
	return fn, ok
}

// Names returns a sorted slice of all registered function names.
func (r *FunctionRegistry) Names() []string {
	r.mu.RLock()
	defer r.mu.RUnlock()
	names := make([]string, 0, len(r.fns))
	for name := range r.fns {
		names = append(names, name)
	}
	sort.Strings(names)
	return names
}

// TypeDefinition describes how a named type converts to and from other types.
type TypeDefinition struct {
	// Name is the unique type identifier (e.g. "datatable", "render").
	Name string

	// From maps source type names to converter functions that produce this type.
	From map[string]func(interface{}) (interface{}, error)

	// To maps target type names to converter functions from this type.
	To map[string]func(interface{}) (interface{}, error)
}

// TypeRegistry is a thread-safe store of TypeDefinitions.
type TypeRegistry struct {
	mu    sync.RWMutex
	types map[string]TypeDefinition
}

// NewTypeRegistry returns an empty TypeRegistry.
func NewTypeRegistry() *TypeRegistry {
	return &TypeRegistry{
		types: make(map[string]TypeDefinition),
	}
}

// Register adds td to the registry, replacing any existing definition with the
// same name.
func (r *TypeRegistry) Register(td TypeDefinition) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.types[td.Name] = td
}

// Get looks up a type definition by name. The second return value is false when
// no definition with that name exists.
func (r *TypeRegistry) Get(name string) (TypeDefinition, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	td, ok := r.types[name]
	return td, ok
}

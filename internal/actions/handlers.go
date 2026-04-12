// internal/actions/handlers.go
package actions

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/spacectx"
)

type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

// HandleListTypes returns all registered action types.
func (h *Handlers) HandleListTypes(w http.ResponseWriter, r *http.Request) {
	types := ListTypes()
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"data": types})
}

// HandleList returns all connectors in the current space.
func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	instances, err := h.svc.List(space)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, instances)
}

// HandleGet returns a single connector.
func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	inst, err := h.svc.Get(space, id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, inst)
}

// createBody is used to parse create/update requests including secrets.
type createBody struct {
	Name         string                 `json:"name"`
	ActionTypeID string                 `json:"actionTypeId"`
	Config       map[string]interface{} `json:"config"`
	Secrets      map[string]interface{} `json:"secrets"`
}

// HandleCreate creates a new connector.
func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var body createBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if body.ActionTypeID == "" {
		httpx.RespondError(w, http.StatusBadRequest, "actionTypeId is required")
		return
	}
	if _, err := GetType(body.ActionTypeID); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	inst := &ActionInstance{
		Name:         body.Name,
		ActionTypeID: body.ActionTypeID,
		Config:       body.Config,
	}
	if inst.Config == nil {
		inst.Config = make(map[string]interface{})
	}

	// Store secrets inside the attributes blob but never return them.
	obj := &savedobj.SavedObject{
		Type:       "action",
		Attributes: instanceToAttrsWithSecrets(inst, body.Secrets),
	}
	created, err := h.svc.store.Create(space, obj)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	inst.ID = created.ID
	httpx.RespondJSON(w, http.StatusOK, inst)
}

// HandleUpdate updates an existing connector.
func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var body createBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	inst := &ActionInstance{
		ID:           id,
		Name:         body.Name,
		ActionTypeID: body.ActionTypeID,
		Config:       body.Config,
	}
	updated, err := h.svc.Update(space, inst)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, updated)
}

// HandleDelete deletes a connector.
func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.svc.Delete(space, id); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

// HandleExecute runs a connector action.
func (h *Handlers) HandleExecute(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var params map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&params); err != nil {
		params = make(map[string]interface{})
	}
	result, err := h.svc.Execute(space, id, params)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, result)
}

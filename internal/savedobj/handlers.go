// internal/savedobj/handlers.go
package savedobj

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/spacectx"
)

type Handlers struct {
	store *Store
}

func NewHandlers(store *Store) *Handlers {
	return &Handlers{store: store}
}

func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objType := chi.URLParam(r, "type")
	var obj SavedObject
	if err := json.NewDecoder(r.Body).Decode(&obj); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	obj.Type = objType

	created, err := h.store.Create(space, &obj)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objType := chi.URLParam(r, "type")
	id := chi.URLParam(r, "id")

	obj, err := h.store.Get(space, objType, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, obj)
}

func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objType := chi.URLParam(r, "type")
	id := chi.URLParam(r, "id")

	var obj SavedObject
	if err := json.NewDecoder(r.Body).Decode(&obj); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	obj.Type = objType
	obj.ID = id

	updated, err := h.store.Update(space, &obj)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, updated)
}

func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objType := chi.URLParam(r, "type")
	id := chi.URLParam(r, "id")

	if err := h.store.Delete(space, objType, id); err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

func (h *Handlers) HandleFind(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	opts := FindOptions{
		Type:    r.URL.Query().Get("type"),
		Search:  r.URL.Query().Get("search"),
		Page:    1,
		PerPage: 20,
	}
	if p := r.URL.Query().Get("page"); p != "" {
		opts.Page, _ = strconv.Atoi(p)
	}
	if pp := r.URL.Query().Get("per_page"); pp != "" {
		opts.PerPage, _ = strconv.Atoi(pp)
	}

	result, err := h.store.Find(space, opts)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	srv.RespondJSON(w, http.StatusOK, result)
}

func (h *Handlers) HandleImport(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	objects, parseErrors := ImportNDJSON(r.Body)

	successCount := 0
	var importErrors []ImportError
	importErrors = append(importErrors, parseErrors...)

	for _, obj := range objects {
		_, err := h.store.Create(space, &obj)
		if err != nil {
			importErrors = append(importErrors, ImportError{
				ID:   obj.ID,
				Type: obj.Type,
				Error: struct {
					Message string `json:"message"`
				}{Message: err.Error()},
			})
		} else {
			successCount++
		}
	}

	srv.RespondJSON(w, http.StatusOK, ImportResponse{
		Success:      len(importErrors) == 0,
		SuccessCount: successCount,
		Errors:       importErrors,
	})
}

func (h *Handlers) HandleExport(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	var req struct {
		Type    string        `json:"type"`
		Objects []BulkGetItem `json:"objects"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	var objects []SavedObject
	if len(req.Objects) > 0 {
		for _, item := range req.Objects {
			obj, err := h.store.Get(space, item.Type, item.ID)
			if err == nil {
				objects = append(objects, *obj)
			}
		}
	} else if req.Type != "" {
		result, _ := h.store.Find(space, FindOptions{Type: req.Type, PerPage: 10000})
		if result != nil {
			objects = result.SavedObjects
		}
	}

	w.Header().Set("Content-Type", "application/x-ndjson")
	ExportNDJSON(objects, w)
}

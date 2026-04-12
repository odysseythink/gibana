// internal/cases/handlers.go
package cases

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	srv "github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/security"
	"github.com/odysseythink/gibana/internal/spacectx"
)

type Handlers struct {
	svc *Service
}

func NewHandlers(svc *Service) *Handlers {
	return &Handlers{svc: svc}
}

func (h *Handlers) HandleList(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	cases, err := h.svc.List(space)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"cases": cases})
}

func (h *Handlers) HandleGet(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	c, err := h.svc.Get(space, id)
	if err != nil {
		srv.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, c)
}

func (h *Handlers) HandleCreate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	author := authorFromContext(r.Context())
	var c Case
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	created, err := h.svc.Create(space, author, &c)
	if err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleUpdate(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	var c Case
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	c.ID = id
	updated, err := h.svc.Update(space, &c)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			srv.RespondError(w, http.StatusNotFound, err.Error())
			return
		}
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, updated)
}

func (h *Handlers) HandleDelete(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.svc.Delete(space, id); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

// ---------- Comments ----------

func (h *Handlers) HandleListComments(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	caseID := chi.URLParam(r, "id")
	comments, err := h.svc.ListComments(space, caseID)
	if err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{"comments": comments})
}

func (h *Handlers) HandleAddComment(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	author := authorFromContext(r.Context())
	caseID := chi.URLParam(r, "id")
	var cm Comment
	if err := json.NewDecoder(r.Body).Decode(&cm); err != nil {
		srv.RespondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	cm.CaseID = caseID
	created, err := h.svc.AddComment(space, author, &cm)
	if err != nil {
		srv.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, created)
}

func (h *Handlers) HandleDeleteComment(w http.ResponseWriter, r *http.Request) {
	space := spacectx.FromContext(r.Context())
	commentID := chi.URLParam(r, "commentId")
	if err := h.svc.DeleteComment(space, commentID); err != nil {
		srv.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	srv.RespondJSON(w, http.StatusOK, map[string]interface{}{})
}

// authorFromContext pulls the username out of the request session if available.
func authorFromContext(ctx context.Context) string {
	session := security.GetSession(ctx)
	if session != nil {
		return session.Username
	}
	return ""
}

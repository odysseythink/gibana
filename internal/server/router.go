// internal/server/router.go
package server

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/odysseythink/gibana/internal/alerts"
	"github.com/odysseythink/gibana/internal/cases"
	"github.com/odysseythink/gibana/internal/config"
	"github.com/odysseythink/gibana/internal/dataview"
	"github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/indexmgmt"
	"github.com/odysseythink/gibana/internal/proxy"
	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/security"
	"github.com/odysseythink/gibana/internal/spaces"
	"github.com/odysseythink/gibana/internal/stackmgmt"
	"github.com/odysseythink/gibana/internal/status"
	"github.com/odysseythink/gibana/internal/uptime"
)

func NewRouter(cfg *config.Config, devMode bool) (chi.Router, *alerts.Scheduler, *uptime.Scheduler) {
	r := chi.NewRouter()

	// ES client with tuned connection pool
	esTransport := &http.Transport{
		MaxIdleConns:        200,
		MaxIdleConnsPerHost: 100,
		IdleConnTimeout:     90 * time.Second,
	}
	esClient := &http.Client{
		Transport: esTransport,
		Timeout:   time.Duration(cfg.Elasticsearch.RequestTimeout) * time.Millisecond,
	}
	esURL := cfg.Elasticsearch.Hosts[0]

	// Services
	hashKey, blockKey := security.DeriveKeys(cfg.Security.EncryptionKey)
	sessionMgr := security.NewSessionManager(hashKey, blockKey, cfg.Security.CookieName)
	sessionTimeout := time.Duration(cfg.Security.SessionTimeout) * time.Millisecond

	authHandler := security.NewAuthHandler(esURL, esClient, sessionMgr, cfg.Security.SessionTimeout)
	store := savedobj.NewStore(esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password)
	soHandlers := savedobj.NewHandlers(store)
	dvService := dataview.NewService(store)
	dvHandlers := dataview.NewHandlers(dvService)
	spacesSvc := spaces.NewService(store)
	if err := spacesSvc.EnsureDefault(); err != nil {
		slog.Warn("Failed to ensure default space", "error", err)
	}
	spacesHandlers := spaces.NewHandlers(spacesSvc)
	alertsSvc := alerts.NewService(store)
	alertsScheduler := alerts.NewScheduler(
		store, alertsSvc, spacesSvc,
		esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password,
	)
	alertsHandlers := alerts.NewHandlers(alertsSvc, alertsScheduler)
	uptimeSvc := uptime.NewService(store)
	uptimeScheduler := uptime.NewScheduler(
		store, uptimeSvc, spacesSvc,
		esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password,
	)
	uptimeHandlers := uptime.NewHandlers(uptimeSvc, uptimeScheduler)
	esProxy := proxy.New(esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password)
	indexSvc := indexmgmt.NewService(esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password)
	indexHandlers := indexmgmt.NewHandlers(indexSvc)
	stackSvc := stackmgmt.NewService(esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password)
	stackHandlers := stackmgmt.NewHandlers(stackSvc)
	casesSvc := cases.NewService(store)
	casesHandlers := cases.NewHandlers(casesSvc)

	// Global middleware
	r.Use(httpx.RequestIDMiddleware)
	r.Use(httpx.LoggingMiddleware)
	r.Use(httpx.RecoveryMiddleware)
	if devMode {
		r.Use(httpx.CORSMiddleware)
	}
	r.Use(httpx.CSRFMiddleware)

	// Public routes (no auth)
	r.Post("/api/security/login", authHandler.HandleLogin)
	r.Get("/api/status", status.NewHandler(esURL, esClient, cfg.Elasticsearch.Username, cfg.Elasticsearch.Password))

	// Protected routes
	r.Group(func(r chi.Router) {
		r.Use(security.AuthMiddleware(sessionMgr, sessionTimeout))
		r.Use(spaces.Middleware)

		r.Get("/api/security/logout", authHandler.HandleLogout)

		// Spaces
		r.Get("/api/spaces/space", spacesHandlers.HandleList)
		r.Post("/api/spaces/space", spacesHandlers.HandleCreate)
		r.Get("/api/spaces/space/{id}", spacesHandlers.HandleGet)
		r.Put("/api/spaces/space/{id}", spacesHandlers.HandleUpdate)
		r.Delete("/api/spaces/space/{id}", spacesHandlers.HandleDelete)

		// Saved objects
		r.Get("/api/saved_objects/_find", soHandlers.HandleFind)
		r.Post("/api/saved_objects/_import", soHandlers.HandleImport)
		r.Post("/api/saved_objects/_export", soHandlers.HandleExport)
		r.Post("/api/saved_objects/{type}", soHandlers.HandleCreate)
		r.Get("/api/saved_objects/{type}/{id}", soHandlers.HandleGet)
		r.Put("/api/saved_objects/{type}/{id}", soHandlers.HandleUpdate)
		r.Delete("/api/saved_objects/{type}/{id}", soHandlers.HandleDelete)

		// Data views
		r.Get("/api/data_views", dvHandlers.HandleList)
		r.Post("/api/data_views/data_view", dvHandlers.HandleCreate)
		r.Get("/api/data_views/data_view/{id}", dvHandlers.HandleGet)
		r.Put("/api/data_views/data_view/{id}", dvHandlers.HandleUpdate)
		r.Delete("/api/data_views/data_view/{id}", dvHandlers.HandleDelete)

		// ES proxy
		r.Post("/internal/search/es", esProxy.HandleSearch)
		r.Post("/internal/search/es/field_caps", esProxy.HandleFieldCaps)
		r.Post("/api/console/proxy", esProxy.HandleConsole)

		// Index management
		r.Get("/api/index_management/indices", indexHandlers.HandleListIndices)
		r.Post("/api/index_management/indices", indexHandlers.HandleCreateIndex)
		r.Get("/api/index_management/indices/{name}", indexHandlers.HandleGetIndex)
		r.Delete("/api/index_management/indices/{name}", indexHandlers.HandleDeleteIndex)
		r.Get("/api/index_management/templates", indexHandlers.HandleListTemplates)
		r.Put("/api/index_management/templates/{name}", indexHandlers.HandlePutTemplate)
		r.Delete("/api/index_management/templates/{name}", indexHandlers.HandleDeleteTemplate)

		// Stack management
		r.Get("/api/security/users", stackHandlers.HandleListUsers)
		r.Put("/api/security/users/{username}", stackHandlers.HandlePutUser)
		r.Delete("/api/security/users/{username}", stackHandlers.HandleDeleteUser)
		r.Get("/api/security/roles", stackHandlers.HandleListRoles)
		r.Get("/api/monitoring/cluster_health", stackHandlers.HandleClusterHealth)
		r.Get("/api/monitoring/nodes", stackHandlers.HandleListNodes)

		// Alerts
		r.Get("/api/alerting/rules", alertsHandlers.HandleList)
		r.Post("/api/alerting/rules", alertsHandlers.HandleCreate)
		r.Get("/api/alerting/rules/{id}", alertsHandlers.HandleGet)
		r.Put("/api/alerting/rules/{id}", alertsHandlers.HandleUpdate)
		r.Delete("/api/alerting/rules/{id}", alertsHandlers.HandleDelete)
		r.Post("/api/alerting/rules/{id}/_run", alertsHandlers.HandleRunNow)

		// Uptime monitors
		r.Get("/api/uptime/monitors", uptimeHandlers.HandleList)
		r.Post("/api/uptime/monitors", uptimeHandlers.HandleCreate)
		r.Get("/api/uptime/monitors/{id}", uptimeHandlers.HandleGet)
		r.Put("/api/uptime/monitors/{id}", uptimeHandlers.HandleUpdate)
		r.Delete("/api/uptime/monitors/{id}", uptimeHandlers.HandleDelete)
		r.Post("/api/uptime/monitors/{id}/_run", uptimeHandlers.HandleRunNow)

		// Cases
		r.Get("/api/cases", casesHandlers.HandleList)
		r.Post("/api/cases", casesHandlers.HandleCreate)
		r.Get("/api/cases/{id}", casesHandlers.HandleGet)
		r.Put("/api/cases/{id}", casesHandlers.HandleUpdate)
		r.Delete("/api/cases/{id}", casesHandlers.HandleDelete)
		r.Get("/api/cases/{id}/comments", casesHandlers.HandleListComments)
		r.Post("/api/cases/{id}/comments", casesHandlers.HandleAddComment)
		r.Delete("/api/cases/comments/{commentId}", casesHandlers.HandleDeleteComment)
	})

	return r, alertsScheduler, uptimeScheduler
}

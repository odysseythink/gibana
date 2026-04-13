// internal/server/router.go
package server

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/odysseythink/gibana/internal/actions"
	"github.com/odysseythink/gibana/internal/alerts"
	"github.com/odysseythink/gibana/internal/apm"
	"github.com/odysseythink/gibana/internal/cases"
	"github.com/odysseythink/gibana/internal/ccr"
	"github.com/odysseythink/gibana/internal/config"
	"github.com/odysseythink/gibana/internal/connectors"
	"github.com/odysseythink/gibana/internal/dataview"
	"github.com/odysseythink/gibana/internal/fleet"
	"github.com/odysseythink/gibana/internal/httpx"
	"github.com/odysseythink/gibana/internal/indexmgmt"
	"github.com/odysseythink/gibana/internal/inference"
	"github.com/odysseythink/gibana/internal/infra"
	"github.com/odysseythink/gibana/internal/ingest"
	"github.com/odysseythink/gibana/internal/licensing"
	"github.com/odysseythink/gibana/internal/logstash"
	"github.com/odysseythink/gibana/internal/ml"
	monitoring_full "github.com/odysseythink/gibana/internal/monitoring_full"
	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
	"github.com/odysseythink/gibana/internal/proxy"
	"github.com/odysseythink/gibana/internal/reindex"
	"github.com/odysseythink/gibana/internal/remoteclusters"
	"github.com/odysseythink/gibana/internal/reporting"
	"github.com/odysseythink/gibana/internal/sampledata"
	"github.com/odysseythink/gibana/internal/savedobj"
	"github.com/odysseythink/gibana/internal/security"
	"github.com/odysseythink/gibana/internal/search_rules"
	"github.com/odysseythink/gibana/internal/search_synonyms"
	"github.com/odysseythink/gibana/internal/security_solution"
	"github.com/odysseythink/gibana/internal/snapshot"
	"github.com/odysseythink/gibana/internal/spaces"
	"github.com/odysseythink/gibana/internal/stackalerts"
	"github.com/odysseythink/gibana/internal/stackmgmt"
	statusPlugin "github.com/odysseythink/gibana/internal/status"
	"github.com/odysseythink/gibana/internal/synthetics"
	"github.com/odysseythink/gibana/internal/upgrade"
	"github.com/odysseythink/gibana/internal/uptime"
	"github.com/odysseythink/gibana/internal/watcher"
)

// NewRouter builds the chi router and a fully-configured plugin registry.
// The registry lifecycle (Start/Stop) is managed by Server.
func NewRouter(cfg *config.Config, devMode bool) (chi.Router, *pluginpkg.Registry) {
	r := chi.NewRouter()

	// ES client with tuned connection pool (shared by all plugins)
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

	// Global middleware
	r.Use(httpx.RequestIDMiddleware)
	r.Use(httpx.LoggingMiddleware)
	r.Use(httpx.RecoveryMiddleware)
	if devMode {
		r.Use(httpx.CORSMiddleware)
	}
	r.Use(httpx.CSRFMiddleware)

	// Security plugin — set up outside the registry so we can derive middleware
	// before wiring the protected group.
	secPlugin := &security.Plugin{}
	setupCtxForSec := pluginpkg.SetupContext{
		ESClient:   esClient,
		ESURL:      esURL,
		ESUser:     cfg.Elasticsearch.Username,
		ESPass:     cfg.Elasticsearch.Password,
		Config:     cfg,
		PluginAPIs: make(map[string]interface{}),
	}
	if err := secPlugin.Setup(setupCtxForSec); err != nil {
		panic("security plugin setup failed: " + err.Error())
	}

	// Public routes (no auth)
	r.Post("/api/security/login", secPlugin.AuthHandler().HandleLogin)

	// Status plugin — also public; build it here to get its handler
	stPlugin := &statusPlugin.Plugin{}
	setupCtxForStatus := pluginpkg.SetupContext{
		ESClient:   esClient,
		ESURL:      esURL,
		ESUser:     cfg.Elasticsearch.Username,
		ESPass:     cfg.Elasticsearch.Password,
		Config:     cfg,
		PluginAPIs: make(map[string]interface{}),
	}
	if err := stPlugin.Setup(setupCtxForStatus); err != nil {
		panic("status plugin setup failed: " + err.Error())
	}
	r.Get("/api/status", stPlugin.Handler())

	// Build the protected sub-router that all domain plugins register onto.
	protectedRouter := chi.NewRouter()

	// Registry for all domain plugins
	registry := pluginpkg.NewRegistry()
	registry.Register(&savedobj.Plugin{})
	registry.Register(&spaces.Plugin{})
	registry.Register(&dataview.Plugin{})
	registry.Register(&indexmgmt.Plugin{})
	registry.Register(&stackmgmt.Plugin{})
	registry.Register(&proxy.Plugin{})
	registry.Register(&cases.Plugin{})
	registry.Register(&alerts.Plugin{})
	registry.Register(&uptime.Plugin{})
	registry.Register(&ingest.Plugin{})
	registry.Register(&snapshot.Plugin{})
	registry.Register(&ccr.Plugin{})
	registry.Register(&remoteclusters.Plugin{})
	registry.Register(&reindex.Plugin{})
	registry.Register(&actions.Plugin{})
	registry.Register(&connectors.Plugin{})
	registry.Register(&watcher.Plugin{})
	registry.Register(&stackalerts.Plugin{})
	registry.Register(&apm.Plugin{})
	registry.Register(&infra.Plugin{})
	registry.Register(&synthetics.Plugin{})
	registry.Register(&security_solution.Plugin{})
	registry.Register(&reporting.Plugin{})
	registry.Register(&licensing.Plugin{})
	registry.Register(&monitoring_full.Plugin{})
	registry.Register(&upgrade.Plugin{})
	registry.Register(&logstash.Plugin{})
	registry.Register(&ml.Plugin{})
	registry.Register(&inference.Plugin{})
	registry.Register(&fleet.Plugin{})
	registry.Register(&sampledata.Plugin{})
	registry.Register(&search_rules.Plugin{})
	registry.Register(&search_synonyms.Plugin{})

	setupCtx := pluginpkg.SetupContext{
		Router:   protectedRouter,
		ESClient: esClient,
		ESURL:    esURL,
		ESUser:   cfg.Elasticsearch.Username,
		ESPass:   cfg.Elasticsearch.Password,
		Config:   cfg,
	}
	if err := registry.Setup(setupCtx); err != nil {
		panic("plugin registry setup failed: " + err.Error())
	}

	// Protected group: auth + space middleware → mount protectedRouter
	r.Group(func(r chi.Router) {
		r.Use(secPlugin.Middleware())
		r.Use(spaces.Middleware)

		r.Get("/api/security/logout", secPlugin.AuthHandler().HandleLogout)
		// Only attach the protected plugin router under /api/* and /internal/*;
		// everything else (SPA routes, static assets) falls through to the outer
		// router's static handler without going through auth.
		r.Handle("/api/*", protectedRouter)
		r.Handle("/internal/*", protectedRouter)
	})

	return r, registry
}

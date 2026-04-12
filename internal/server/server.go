// internal/serverapp/server.go
package server

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/odysseythink/gibana/internal/config"
	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

type Server struct {
	httpServer *http.Server
	config     *config.Config
	registry   *pluginpkg.Registry
}

func New(cfg *config.Config, devMode bool) *Server {
	router, registry := NewRouter(cfg, devMode)

	if !devMode {
		// Serve embedded frontend for non-dev mode
		SetupStaticHandler(router)
	}

	return &Server{
		httpServer: &http.Server{
			Addr:         fmt.Sprintf("%s:%d", cfg.Server.Host, cfg.Server.Port),
			Handler:      router,
			ReadTimeout:  30 * time.Second,
			WriteTimeout: 60 * time.Second,
			IdleTimeout:  120 * time.Second,
		},
		config:   cfg,
		registry: registry,
	}
}

func (s *Server) Start() error {
	slog.Info("Kibana-Go starting", "addr", s.httpServer.Addr)
	if err := s.registry.Start(pluginpkg.StartContext{}); err != nil {
		return fmt.Errorf("plugin start failed: %w", err)
	}
	return s.httpServer.ListenAndServe()
}

func (s *Server) Shutdown(ctx context.Context) error {
	slog.Info("Kibana-Go shutting down")
	s.registry.Stop(ctx)
	return s.httpServer.Shutdown(ctx)
}

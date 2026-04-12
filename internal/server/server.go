// internal/serverapp/server.go
package server

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/odysseythink/gibana/internal/alerts"
	"github.com/odysseythink/gibana/internal/config"
	"github.com/odysseythink/gibana/internal/uptime"
)

type Server struct {
	httpServer      *http.Server
	config          *config.Config
	scheduler       *alerts.Scheduler
	uptimeScheduler *uptime.Scheduler
}

func New(cfg *config.Config, devMode bool) *Server {
	router, scheduler, uptimeScheduler := NewRouter(cfg, devMode)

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
		config:          cfg,
		scheduler:       scheduler,
		uptimeScheduler: uptimeScheduler,
	}
}

func (s *Server) Start() error {
	slog.Info("Kibana-Go starting", "addr", s.httpServer.Addr)
	if s.scheduler != nil {
		s.scheduler.Start(context.Background())
	}
	if s.uptimeScheduler != nil {
		s.uptimeScheduler.Start(context.Background())
	}
	return s.httpServer.ListenAndServe()
}

func (s *Server) Shutdown(ctx context.Context) error {
	slog.Info("Kibana-Go shutting down")
	if s.uptimeScheduler != nil {
		s.uptimeScheduler.Stop()
	}
	if s.scheduler != nil {
		s.scheduler.Stop()
	}
	return s.httpServer.Shutdown(ctx)
}

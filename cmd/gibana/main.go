// cmd/gibana/main.go
package main

import (
	"context"
	"embed"
	"flag"
	"io/fs"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/odysseythink/gibana/internal/config"
	"github.com/odysseythink/gibana/internal/server"
)

//go:embed all:frontend-dist
var frontendDist embed.FS

func main() {
	configPath := flag.String("c", "config/gibana.yml", "Path to gibana.yml config file")
	devMode := flag.Bool("dev", false, "Enable development mode (CORS, no embedded frontend)")
	flag.Parse()

	cfg, err := config.Load(*configPath)
	if err != nil {
		slog.Error("Failed to load config", "error", err)
		os.Exit(1)
	}

	if cfg.Security.EncryptionKey == "" {
		slog.Error("security.encryptionKey must be set in gibana.yml or GIBANA_SECURITY_ENCRYPTIONKEY env var")
		os.Exit(1)
	}

	if !*devMode {
		distFS, err := fs.Sub(frontendDist, "frontend-dist")
		if err != nil {
			slog.Error("Failed to read embedded frontend", "error", err)
			os.Exit(1)
		}
		server.SetFrontendFS(distFS)
	}

	srv := server.New(cfg, *devMode)

	// Graceful shutdown
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGTERM, syscall.SIGINT)

	go func() {
		if err := srv.Start(); err != nil {
			slog.Error("Server error", "error", err)
			os.Exit(1)
		}
	}()

	<-stop
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	srv.Shutdown(ctx)
}

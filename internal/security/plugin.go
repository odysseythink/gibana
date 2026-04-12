package security

import (
	"context"
	"net/http"
	"time"

	"github.com/odysseythink/gibana/internal/config"
	pluginpkg "github.com/odysseythink/gibana/internal/plugin"
)

// Plugin wraps SessionManager and AuthHandler as a plugin.
type Plugin struct {
	sessionMgr  *SessionManager
	authHandler *AuthHandler
	timeout     time.Duration
}

func (p *Plugin) ID() string           { return "security" }
func (p *Plugin) Dependencies() []string { return nil }

func (p *Plugin) Setup(ctx pluginpkg.SetupContext) error {
	cfg := ctx.Config.(*config.Config)

	hashKey, blockKey := DeriveKeys(cfg.Security.EncryptionKey)
	p.sessionMgr = NewSessionManager(hashKey, blockKey, cfg.Security.CookieName)
	p.timeout = time.Duration(cfg.Security.SessionTimeout) * time.Millisecond
	p.authHandler = NewAuthHandler(ctx.ESURL, ctx.ESClient, p.sessionMgr, cfg.Security.SessionTimeout)

	// Login is a public route registered by the router directly using AuthHandler.
	// Logout is protected and registered on the protected group; expose authHandler for that.
	return nil
}

func (p *Plugin) Start(_ pluginpkg.StartContext) error { return nil }
func (p *Plugin) Stop(_ context.Context) error         { return nil }

// AuthHandler returns the handler for login/logout routes.
func (p *Plugin) AuthHandler() *AuthHandler { return p.authHandler }

// Middleware returns the auth middleware using stored session manager and timeout.
func (p *Plugin) Middleware() func(http.Handler) http.Handler {
	return AuthMiddleware(p.sessionMgr, p.timeout)
}

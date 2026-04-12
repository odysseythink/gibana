// internal/security/session.go
package security

import (
	"crypto/sha256"
	"encoding/json"
	"errors"
	"time"

	"github.com/gorilla/securecookie"
)

type Session struct {
	Username string    `json:"username"`
	Roles    []string  `json:"roles"`
	Expiry   time.Time `json:"expiry"`
}

type SessionManager struct {
	sc         *securecookie.SecureCookie
	cookieName string
}

// DeriveKeys derives a 32-byte hash key and 32-byte block key from a master secret.
// This lets users configure a single encryptionKey in kibana.yml and avoids length-mismatch crashes.
func DeriveKeys(masterSecret string) (hashKey, blockKey string) {
	h1 := sha256.Sum256([]byte("gibana-hash|" + masterSecret))
	h2 := sha256.Sum256([]byte("gibana-block|" + masterSecret))
	return string(h1[:]), string(h2[:])
}

func NewSessionManager(hashKey, blockKey, cookieName string) *SessionManager {
	hk := []byte(hashKey)
	bk := []byte(blockKey)
	if len(bk) != 16 && len(bk) != 24 && len(bk) != 32 {
		bk = nil // disable encryption if key is invalid length
	}
	return &SessionManager{
		sc:         securecookie.New(hk, bk),
		cookieName: cookieName,
	}
}

func (sm *SessionManager) Encode(s *Session) (string, error) {
	data, err := json.Marshal(s)
	if err != nil {
		return "", err
	}
	return sm.sc.Encode(sm.cookieName, data)
}

func (sm *SessionManager) Decode(value string) (*Session, error) {
	var data []byte
	if err := sm.sc.Decode(sm.cookieName, value, &data); err != nil {
		return nil, err
	}
	var s Session
	if err := json.Unmarshal(data, &s); err != nil {
		return nil, err
	}
	if time.Now().After(s.Expiry) {
		return nil, errors.New("session expired")
	}
	return &s, nil
}

func (sm *SessionManager) CookieName() string {
	return sm.cookieName
}

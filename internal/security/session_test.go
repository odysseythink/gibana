// internal/security/session_test.go
package security

import (
	"testing"
	"time"
)

func TestSessionEncodeDecode(t *testing.T) {
	hashKey, blockKey := DeriveKeys("test-master-secret")
	sm := NewSessionManager(hashKey, blockKey, "sid")

	original := &Session{
		Username: "admin",
		Roles:    []string{"superuser"},
		Expiry:   time.Now().Add(1 * time.Hour),
	}

	encoded, err := sm.Encode(original)
	if err != nil {
		t.Fatalf("encode error: %v", err)
	}

	decoded, err := sm.Decode(encoded)
	if err != nil {
		t.Fatalf("decode error: %v", err)
	}
	if decoded.Username != "admin" {
		t.Errorf("expected admin, got %s", decoded.Username)
	}
	if len(decoded.Roles) != 1 || decoded.Roles[0] != "superuser" {
		t.Errorf("unexpected roles: %v", decoded.Roles)
	}
}

func TestSessionDecodeExpired(t *testing.T) {
	hashKey, blockKey := DeriveKeys("test-master-secret")
	sm := NewSessionManager(hashKey, blockKey, "sid")

	expired := &Session{
		Username: "admin",
		Roles:    []string{},
		Expiry:   time.Now().Add(-1 * time.Hour),
	}

	encoded, _ := sm.Encode(expired)
	_, err := sm.Decode(encoded)
	if err == nil {
		t.Fatal("expected error for expired session")
	}
}

func TestSessionDecodeTampered(t *testing.T) {
	hashKey, blockKey := DeriveKeys("test-master-secret")
	sm := NewSessionManager(hashKey, blockKey, "sid")

	_, err := sm.Decode("tampered-garbage-value")
	if err == nil {
		t.Fatal("expected error for tampered cookie")
	}
}

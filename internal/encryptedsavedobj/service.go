package encryptedsavedobj

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"fmt"
	"io"
)

// Service provides AES-256-GCM encryption/decryption for saved object attributes.
type Service struct {
	gcm cipher.AEAD
}

// NewService creates a Service using the given 32-byte key. Panics if the key is not 32 bytes.
func NewService(key []byte) *Service {
	if len(key) != 32 {
		panic(fmt.Sprintf("encryptedsavedobj: key must be 32 bytes, got %d", len(key)))
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		panic(fmt.Sprintf("encryptedsavedobj: failed to create cipher: %v", err))
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		panic(fmt.Sprintf("encryptedsavedobj: failed to create GCM: %v", err))
	}
	return &Service{gcm: gcm}
}

// Encrypt encrypts plaintext using AES-256-GCM with a random nonce prepended to the output.
func (s *Service) Encrypt(plaintext []byte) ([]byte, error) {
	nonce := make([]byte, s.gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, fmt.Errorf("encryptedsavedobj: failed to generate nonce: %w", err)
	}
	ciphertext := s.gcm.Seal(nonce, nonce, plaintext, nil)
	return ciphertext, nil
}

// Decrypt extracts the nonce and decrypts the ciphertext.
func (s *Service) Decrypt(ciphertext []byte) ([]byte, error) {
	nonceSize := s.gcm.NonceSize()
	if len(ciphertext) < nonceSize {
		return nil, fmt.Errorf("encryptedsavedobj: ciphertext too short")
	}
	nonce, data := ciphertext[:nonceSize], ciphertext[nonceSize:]
	plaintext, err := s.gcm.Open(nil, nonce, data, nil)
	if err != nil {
		return nil, fmt.Errorf("encryptedsavedobj: decryption failed: %w", err)
	}
	return plaintext, nil
}

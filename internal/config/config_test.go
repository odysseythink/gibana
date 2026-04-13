// internal/config/config_test.go
package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadValidConfig(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "gibana.yml")
	os.WriteFile(path, []byte(`
server:
  port: 5601
  host: "0.0.0.0"
elasticsearch:
  hosts:
    - "http://localhost:9200"
  username: "gibana_system"
  password: "changeme"
  requestTimeout: 30000
logging:
  level: info
security:
  sessionTimeout: 3600000
  cookieName: "sid"
  encryptionKey: "a]V:X#5wR7f*3LE4nKz"
`), 0644)

	cfg, err := Load(path)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.Server.Port != 5601 {
		t.Errorf("expected port 5601, got %d", cfg.Server.Port)
	}
	if cfg.Elasticsearch.Hosts[0] != "http://localhost:9200" {
		t.Errorf("unexpected ES host: %s", cfg.Elasticsearch.Hosts[0])
	}
	if cfg.Elasticsearch.Password != "changeme" {
		t.Errorf("unexpected password: %s", cfg.Elasticsearch.Password)
	}
	if cfg.Security.SessionTimeout != 3600000 {
		t.Errorf("unexpected session timeout: %d", cfg.Security.SessionTimeout)
	}
}

func TestLoadMissingFileReturnsDefaults(t *testing.T) {
	cfg, err := Load("/nonexistent/gibana.yml")
	if err != nil {
		t.Fatalf("unexpected error for missing file: %v", err)
	}
	if cfg.Server.Port != 5601 {
		t.Errorf("expected default port 5601, got %d", cfg.Server.Port)
	}
	if cfg.Elasticsearch.RequestTimeout != 30000 {
		t.Errorf("expected default timeout 30000, got %d", cfg.Elasticsearch.RequestTimeout)
	}
}

func TestLoadEnvOverrides(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "gibana.yml")
	os.WriteFile(path, []byte("server:\n  port: 5601\n"), 0644)

	t.Setenv("GIBANA_SERVER_PORT", "9999")
	t.Setenv("GIBANA_ELASTICSEARCH_HOSTS", "http://es1:9200,http://es2:9200")

	cfg, err := Load(path)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.Server.Port != 9999 {
		t.Errorf("expected env override port 9999, got %d", cfg.Server.Port)
	}
	if len(cfg.Elasticsearch.Hosts) != 2 {
		t.Errorf("expected 2 ES hosts from env, got %d", len(cfg.Elasticsearch.Hosts))
	}
}

func TestLoadInvalidYAML(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "gibana.yml")
	os.WriteFile(path, []byte("{{invalid yaml"), 0644)

	_, err := Load(path)
	if err == nil {
		t.Fatal("expected error for invalid YAML")
	}
}

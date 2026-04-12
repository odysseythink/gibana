// internal/config/config.go
package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"

	"gopkg.in/yaml.v3"
)

type Config struct {
	Server        ServerConfig        `yaml:"server"`
	Elasticsearch ElasticsearchConfig `yaml:"elasticsearch"`
	Logging       LoggingConfig       `yaml:"logging"`
	Security      SecurityConfig      `yaml:"security"`
}

type ServerConfig struct {
	Port     int    `yaml:"port"`
	Host     string `yaml:"host"`
	BasePath string `yaml:"basePath"`
}

type ElasticsearchConfig struct {
	Hosts          []string `yaml:"hosts"`
	Username       string   `yaml:"username"`
	Password       string   `yaml:"password"`
	RequestTimeout int      `yaml:"requestTimeout"`
}

type LoggingConfig struct {
	Level string `yaml:"level"`
}

type SecurityConfig struct {
	SessionTimeout int    `yaml:"sessionTimeout"`
	CookieName     string `yaml:"cookieName"`
	EncryptionKey  string `yaml:"encryptionKey"`
}

func defaults() *Config {
	return &Config{
		Server: ServerConfig{
			Port: 5601,
			Host: "0.0.0.0",
		},
		Elasticsearch: ElasticsearchConfig{
			Hosts:          []string{"http://localhost:9200"},
			Username:       "kibana_system",
			RequestTimeout: 30000,
		},
		Logging: LoggingConfig{
			Level: "info",
		},
		Security: SecurityConfig{
			SessionTimeout: 3600000,
			CookieName:     "sid",
		},
	}
}

func Load(path string) (*Config, error) {
	cfg := defaults()

	data, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			applyEnvOverrides(cfg)
			return cfg, nil
		}
		return nil, fmt.Errorf("reading config: %w", err)
	}

	if err := yaml.Unmarshal(data, cfg); err != nil {
		return nil, fmt.Errorf("parsing config: %w", err)
	}

	applyEnvOverrides(cfg)
	return cfg, nil
}

func applyEnvOverrides(cfg *Config) {
	if v := os.Getenv("KIBANA_SERVER_PORT"); v != "" {
		if port, err := strconv.Atoi(v); err == nil {
			cfg.Server.Port = port
		}
	}
	if v := os.Getenv("KIBANA_SERVER_HOST"); v != "" {
		cfg.Server.Host = v
	}
	if v := os.Getenv("KIBANA_ELASTICSEARCH_HOSTS"); v != "" {
		cfg.Elasticsearch.Hosts = strings.Split(v, ",")
	}
	if v := os.Getenv("KIBANA_ELASTICSEARCH_USERNAME"); v != "" {
		cfg.Elasticsearch.Username = v
	}
	if v := os.Getenv("KIBANA_ELASTICSEARCH_PASSWORD"); v != "" {
		cfg.Elasticsearch.Password = v
	}
	if v := os.Getenv("KIBANA_SECURITY_ENCRYPTIONKEY"); v != "" {
		cfg.Security.EncryptionKey = v
	}
}

.PHONY: build dev test clean docker frontend-build go-build embed-sync

BUILD_DIR := bin
FRONTEND_DIR := frontend
EMBED_DIR := cmd/gibana/frontend-dist

build: frontend-build embed-sync go-build

go-build:
	go build -o $(BUILD_DIR)/gibana ./cmd/gibana

frontend-build:
	cd $(FRONTEND_DIR) && npm ci && npm run build

embed-sync:
	rm -rf $(EMBED_DIR)
	mkdir -p $(EMBED_DIR)
	cp -r $(FRONTEND_DIR)/dist/. $(EMBED_DIR)/

dev:
	air -c .air.toml

test:
	go test ./...
	cd $(FRONTEND_DIR) && npm test

clean:
	rm -rf $(BUILD_DIR) $(FRONTEND_DIR)/dist
	find $(EMBED_DIR) -mindepth 1 ! -name 'README.md' ! -name '.gitkeep' -delete 2>/dev/null || true

docker:
	docker build -t gibana .

# Gibana

[English](#english) | [中文](#中文)

---

## English

Gibana is a from-scratch **Go + React** rewrite of a Kibana subset. It ships as a single embeddable binary that provides the core observability experience of Kibana with a much lighter footprint.

### Highlights

- **Backend** — Go 1.25 + chi router. Every route is assembled in one place: `internal/server/router.go`. Domain packages (`alerts`, `uptime`, `dataview`, `cases`, `spaces`, …) all follow the same `types.go` / `service.go` / `handlers.go` shape.
- **Frontend** — React 18 + TypeScript + Vite, UI built on Elastic EUI and Elastic Charts, data layer with TanStack Query, routing with react-router v7. One directory per feature under `frontend/src/plugins/<feature>/`.
- **Persistence** — no application database. All Kibana-style saved objects (dashboards, visualizations, data views, alert rules, spaces, cases, …) live as documents in the Elasticsearch `.kibana` index, accessed through `internal/savedobj`.
- **Spaces** — carried in the `kbn-space` header, read on the server via `spacectx`, injected on the client by `services/http`.
- **Security** — `gorilla/securecookie` session cookies; credentials are validated against Elasticsearch. Every non-GET request must carry the `kbn-xsrf` header.
- **Scheduling** — `alerts.Scheduler` and `uptime.Scheduler` are owned by the `Server` lifecycle (started in `Server.Start`, stopped in `Server.Shutdown`).
- **Deployment** — production builds embed the frontend bundle via `//go:embed` into a single `bin/gibana` binary, listening on `:5601`. A multi-stage Dockerfile is also provided.

### Quick start

All commands run from `gibana/`.

```bash
make build          # prod build: frontend → embed-sync → go build → bin/gibana
make dev            # air hot-reload backend (--dev mode: no embedded frontend, CORS on)
cd frontend && npm run dev   # Vite dev server on :3000, proxies /api and /internal to :5601
make test           # go test ./... + Vitest
make docker         # build the gibana image
make clean          # remove build artifacts
```

`security.encryptionKey` is required at startup — the binary exits immediately if it is unset. Configure it via `config/kibana.yml` or the env var `KIBANA_SECURITY_ENCRYPTIONKEY`.

Other common env overrides: `KIBANA_SERVER_PORT`, `KIBANA_SERVER_HOST`, `KIBANA_ELASTICSEARCH_HOSTS` (comma-separated), `KIBANA_ELASTICSEARCH_USERNAME`, `KIBANA_ELASTICSEARCH_PASSWORD`.

### Layout

```
cmd/gibana/         entrypoint; embeds the frontend bundle
internal/
  server/           route assembly (router.go is the API map)
  config/           YAML + env overrides
  httpx/            shared middleware and JSON helpers
  security/         sessions, auth middleware
  savedobj/         .kibana document store (persistence base)
  spaces/ spacectx/ multi-space support
  proxy/            authenticated passthrough to Elasticsearch
  indexmgmt/ stackmgmt/ thin ES wrappers for Stack Management
  alerts/ uptime/   saved objects + background schedulers
  cases/ dataview/ status/
frontend/
  src/core/         App, Chrome shell
  src/services/     http, notifications, chrome, spaces singletons
  src/plugins/      one directory per feature, named after upstream Kibana plugins
```

### Conventions for new features

1. A new persisted entity = a new saved-object type in `internal/savedobj`. Do not introduce new ES indices.
2. Read the current space with `spacectx.FromContext(r.Context())` on the server; call `http.setCurrentSpace(...)` on the client.
3. Non-GET requests must include `kbn-xsrf`; `services/http` already does this on the frontend.
4. Dev vs. prod is a single flag: `--dev` skips the embedded frontend and enables CORS. There is no separate dev binary.
5. Background work goes through the `Server.Start` / `Server.Shutdown` lifecycle — do not start or stop schedulers from handlers.

### Reference

The sibling `kibana-9.3.3/` directory contains upstream Kibana 9.3.3 source as a read-only behavioral reference. It is not built.

---

## 中文

Gibana 是一个从零开始的 **Go + React** Kibana 子集重写项目。它以单个可嵌入的二进制形式提供 Kibana 的核心可观测性体验，运行时占用显著更低。

### 项目特点

- **后端** — Go 1.25 + chi 路由。所有路由集中在 `internal/server/router.go` 装配；领域包（`alerts`、`uptime`、`dataview`、`cases`、`spaces` 等）统一采用 `types.go` / `service.go` / `handlers.go` 结构。
- **前端** — React 18 + TypeScript + Vite，UI 基于 Elastic EUI 与 Elastic Charts，数据层使用 TanStack Query，路由使用 react-router v7。每个功能对应 `frontend/src/plugins/<feature>/` 目录。
- **持久化** — 没有独立的应用数据库。所有 Kibana 风格的 saved object（仪表板、可视化、data view、告警规则、spaces、cases 等）都作为文档存储在 Elasticsearch 的 `.kibana` 索引中，统一通过 `internal/savedobj` 访问。
- **Spaces** — 通过 `kbn-space` 请求头传递，后端经 `spacectx` 读取，前端由 `services/http` 自动注入。
- **安全** — `gorilla/securecookie` 会话 Cookie；凭据交由 Elasticsearch 校验。所有非 GET 请求必须携带 `kbn-xsrf` 头。
- **调度** — `alerts.Scheduler` 与 `uptime.Scheduler` 由 `Server` 生命周期统一启停（`Server.Start` 启动、`Server.Shutdown` 停止）。
- **部署形态** — 生产构建将前端产物通过 `//go:embed` 嵌入到单个 `bin/gibana` 二进制中，默认监听 `:5601`；同时提供多阶段 Dockerfile。

### 快速开始

所有命令都在 `gibana/` 目录下执行。

```bash
make build          # 生产构建：前端打包 → 嵌入 → Go 构建，产物 bin/gibana
make dev            # air 热重载后端（--dev 模式：不加载嵌入前端、开启 CORS）
cd frontend && npm run dev   # Vite 开发服务器 :3000，代理 /api 与 /internal 到 :5601
make test           # go test ./... + Vitest
make docker         # 构建 gibana 镜像
make clean          # 清理构建产物
```

启动前必须设置 `security.encryptionKey`，否则二进制会立即退出。可写入 `config/kibana.yml`，或通过环境变量 `KIBANA_SECURITY_ENCRYPTIONKEY` 注入。

其他常用环境变量：`KIBANA_SERVER_PORT`、`KIBANA_SERVER_HOST`、`KIBANA_ELASTICSEARCH_HOSTS`（逗号分隔）、`KIBANA_ELASTICSEARCH_USERNAME`、`KIBANA_ELASTICSEARCH_PASSWORD`。

### 目录结构

```
cmd/gibana/         入口，嵌入前端产物
internal/
  server/           路由装配（router.go 是 API 地图）
  config/           YAML + 环境变量
  httpx/            通用中间件与 JSON 响应
  security/         会话、认证中间件
  savedobj/         .kibana 文档存储（持久化基座）
  spaces/ spacectx/ 多空间支持
  proxy/            对 Elasticsearch 的鉴权直通
  indexmgmt/ stackmgmt/ Stack Management 的 ES 封装
  alerts/ uptime/   saved object + 后台调度器
  cases/ dataview/ status/
frontend/
  src/core/         App、Chrome 外壳
  src/services/     http、notifications、chrome、spaces 等单例
  src/plugins/      每个功能一个目录，命名对齐上游 Kibana 插件
```

### 新增功能约定

1. 新的持久化实体 = `internal/savedobj` 中新的 saved object 类型，不要另开 ES 索引。
2. 服务端使用 `spacectx.FromContext(r.Context())` 读取当前 space；前端调用 `http.setCurrentSpace(...)` 切换 space。
3. 非 GET 请求必须带 `kbn-xsrf` 头，前端 `services/http` 已自动处理。
4. 开发/生产仅以 `--dev` 标志区分：`--dev` 跳过嵌入前端并启用 CORS，不存在单独的开发二进制。
5. 后台任务走 `Server.Start` / `Server.Shutdown` 生命周期，不要在 handler 中启停调度器。

### 参考

仓库同级的 `kibana-9.3.3/` 目录包含上游 Kibana 9.3.3 源码，仅作为只读的行为参考，不参与构建。

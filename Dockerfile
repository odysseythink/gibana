# Stage 1: Build frontend
FROM node:20-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Go binary
FROM golang:1.25-alpine AS backend
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend /app/frontend/dist ./frontend/dist
RUN rm -rf ./cmd/gibana/frontend-dist && mkdir -p ./cmd/gibana/frontend-dist && cp -r ./frontend/dist/. ./cmd/gibana/frontend-dist/
RUN CGO_ENABLED=0 go build -o /gibana ./cmd/gibana

# Stage 3: Runtime
FROM alpine:3.19
RUN apk add --no-cache ca-certificates
COPY --from=backend /gibana /usr/local/bin/gibana
COPY config/gibana.yml /etc/gibana/gibana.yml
EXPOSE 5601
ENTRYPOINT ["gibana"]
CMD ["-c", "/etc/gibana/gibana.yml"]

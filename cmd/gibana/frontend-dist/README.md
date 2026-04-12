# Frontend Embed Directory

This directory is the target of the `//go:embed all:frontend-dist` directive in
`cmd/gibana/main.go`. At build time the compiled frontend assets
(`frontend/dist/*`) are copied here so the Go binary can bundle the SPA.

On a fresh checkout this directory contains only this README.md. Run
`make build` (or `make embed-sync` after a frontend build) to populate it
with the real SPA. Everything in this directory except README.md is
gitignored.

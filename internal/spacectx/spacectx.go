// Package spacectx provides the request-context key for the current space.
// This is a leaf package so savedobj, dataview, and spaces can all read from
// request context without creating an import cycle through spaces → savedobj.
package spacectx

import "context"

type contextKey string

const SpaceContextKey contextKey = "space"

const DefaultSpaceID = "default"

// FromContext extracts the current space ID from the request context.
// Returns "default" if not set.
func FromContext(ctx context.Context) string {
	if v, ok := ctx.Value(SpaceContextKey).(string); ok && v != "" {
		return v
	}
	return DefaultSpaceID
}

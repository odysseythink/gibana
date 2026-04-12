package spacectx

import (
	"context"
	"testing"
)

func TestFromContextFallback(t *testing.T) {
	ctx := context.Background()
	space := FromContext(ctx)
	if space != DefaultSpaceID {
		t.Errorf("expected default from empty context, got %s", space)
	}
}

func TestFromContextSet(t *testing.T) {
	ctx := context.WithValue(context.Background(), SpaceContextKey, "dev")
	space := FromContext(ctx)
	if space != "dev" {
		t.Errorf("expected dev, got %s", space)
	}
}

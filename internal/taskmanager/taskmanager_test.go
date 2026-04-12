package taskmanager

import (
	"context"
	"sync/atomic"
	"testing"
	"time"
)

func TestTaskManagerRegistersAndRuns(t *testing.T) {
	tm := New()

	var count int64
	tm.RegisterTaskType("counter", TaskTypeDef{
		Timeout: time.Second,
		Run: func(ctx context.Context, params map[string]interface{}) error {
			atomic.AddInt64(&count, 1)
			return nil
		},
	})

	err := tm.Schedule(TaskInstance{
		ID:       "t1",
		TaskType: "counter",
		Interval: 100 * time.Millisecond,
	})
	if err != nil {
		t.Fatalf("unexpected schedule error: %v", err)
	}

	ctx := context.Background()
	tm.Start(ctx)
	time.Sleep(350 * time.Millisecond)
	tm.Stop()

	got := atomic.LoadInt64(&count)
	if got < 2 || got > 5 {
		t.Errorf("expected 2-5 runs in 350ms with 100ms interval, got %d", got)
	}
}

func TestTaskManagerUnknownType(t *testing.T) {
	tm := New()

	err := tm.Schedule(TaskInstance{
		ID:       "t2",
		TaskType: "nonexistent",
		Interval: time.Second,
	})
	if err == nil {
		t.Fatal("expected error for unknown task type, got nil")
	}
}

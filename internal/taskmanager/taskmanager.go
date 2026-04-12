package taskmanager

import (
	"context"
	"fmt"
	"sync"
	"time"
)

// TaskTypeDef defines a task type with a timeout and a run function.
type TaskTypeDef struct {
	Timeout time.Duration
	Run     func(ctx context.Context, params map[string]interface{}) error
}

// TaskInstance represents a scheduled task.
type TaskInstance struct {
	ID       string
	TaskType string
	Interval time.Duration
	Params   map[string]interface{}
}

type scheduledTask struct {
	instance TaskInstance
	lastRun  time.Time
}

// TaskManager manages task types and scheduled task instances.
type TaskManager struct {
	mu        sync.RWMutex
	taskTypes map[string]TaskTypeDef
	tasks     map[string]*scheduledTask

	stopCh  chan struct{}
	stopped chan struct{}
	wg      sync.WaitGroup
}

// New creates a new TaskManager.
func New() *TaskManager {
	return &TaskManager{
		taskTypes: make(map[string]TaskTypeDef),
		tasks:     make(map[string]*scheduledTask),
		stopCh:    make(chan struct{}),
		stopped:   make(chan struct{}),
	}
}

// RegisterTaskType registers a task type definition by name.
func (tm *TaskManager) RegisterTaskType(name string, def TaskTypeDef) {
	tm.mu.Lock()
	defer tm.mu.Unlock()
	tm.taskTypes[name] = def
}

// Schedule adds a task instance. Returns an error if the task type is unknown.
func (tm *TaskManager) Schedule(task TaskInstance) error {
	tm.mu.Lock()
	defer tm.mu.Unlock()
	if _, ok := tm.taskTypes[task.TaskType]; !ok {
		return fmt.Errorf("taskmanager: unknown task type %q", task.TaskType)
	}
	tm.tasks[task.ID] = &scheduledTask{instance: task}
	return nil
}

// Unschedule removes a task by ID.
func (tm *TaskManager) Unschedule(id string) {
	tm.mu.Lock()
	defer tm.mu.Unlock()
	delete(tm.tasks, id)
}

// Start begins the tick loop which runs due tasks. It is non-blocking.
func (tm *TaskManager) Start(ctx context.Context) {
	// Reset channels in case Start is called after a previous Stop.
	tm.stopCh = make(chan struct{})
	tm.stopped = make(chan struct{})

	go tm.loop(ctx)
}

func (tm *TaskManager) loop(ctx context.Context) {
	defer close(tm.stopped)
	ticker := time.NewTicker(10 * time.Millisecond)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			tm.wg.Wait()
			return
		case <-tm.stopCh:
			tm.wg.Wait()
			return
		case now := <-ticker.C:
			tm.runDue(ctx, now)
		}
	}
}

func (tm *TaskManager) runDue(ctx context.Context, now time.Time) {
	tm.mu.Lock()
	type pending struct {
		st  *scheduledTask
		def TaskTypeDef
	}
	var due []pending
	for _, st := range tm.tasks {
		if now.Sub(st.lastRun) >= st.instance.Interval {
			def, ok := tm.taskTypes[st.instance.TaskType]
			if !ok {
				continue
			}
			st.lastRun = now
			due = append(due, pending{st, def})
		}
	}
	tm.mu.Unlock()

	for _, p := range due {
		p := p
		tm.wg.Add(1)
		go func() {
			defer tm.wg.Done()
			runCtx := ctx
			if p.def.Timeout > 0 {
				var cancel context.CancelFunc
				runCtx, cancel = context.WithTimeout(ctx, p.def.Timeout)
				defer cancel()
			}
			_ = p.def.Run(runCtx, p.st.instance.Params)
		}()
	}
}

// Stop signals the loop to stop and waits for all running tasks to finish.
func (tm *TaskManager) Stop() {
	close(tm.stopCh)
	<-tm.stopped
}

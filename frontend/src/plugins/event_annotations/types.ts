export interface EventAnnotation {
  id: string;
  label: string;
  /** ISO timestamp or relative expression like "now-1h" */
  time: string;
  color?: string;
  icon?: string;
  /** Optional text description shown in tooltip */
  description?: string;
  /** Whether the annotation is visible */
  hidden?: boolean;
}

export interface EventAnnotationGroup {
  id: string;
  title: string;
  annotations: EventAnnotation[];
  dataViewId?: string;
}

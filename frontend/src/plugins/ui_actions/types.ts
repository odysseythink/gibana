export interface Trigger {
  id: string;
  title?: string;
  description?: string;
}

export interface Action<Context extends object = object> {
  id: string;
  type: string;
  order?: number;
  getDisplayName(context: Context): string;
  getIconType?(context: Context): string;
  isCompatible(context: Context): Promise<boolean>;
  execute(context: Context): Promise<void>;
}

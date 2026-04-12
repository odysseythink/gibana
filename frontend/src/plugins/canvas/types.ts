export interface Workpad {
  id: string;
  name: string;
  width: number;    // canvas width in px (default 1080)
  height: number;   // canvas height in px (default 720)
  pages: WorkpadPage[];
  css?: string;     // custom CSS
  colors?: string[]; // color palette
}

export interface WorkpadPage {
  id: string;
  elements: WorkpadElement[];
  style?: Record<string, unknown>;
  transition?: { name: string; duration: number };
}

export interface WorkpadElement {
  id: string;
  expression: string;   // Kibana expression string
  position: ElementPosition;
  filter?: string;
}

export interface ElementPosition {
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;   // rotation in degrees
}

import { createContext, useContext } from 'react';

export interface Space {
  id: string;
  name: string;
  description?: string;
  color?: string;
  initials?: string;
  disabledFeatures?: string[];
}

export interface SpaceContextValue {
  current: string;
  setCurrent: (id: string) => void;
}

export const SpaceContext = createContext<SpaceContextValue>({
  current: 'default',
  setCurrent: () => {},
});

export const useSpace = () => useContext(SpaceContext);

const STORAGE_KEY = 'gibana-current-space';

export function loadInitialSpace(): string {
  return localStorage.getItem(STORAGE_KEY) || 'default';
}

export function persistCurrentSpace(id: string): void {
  localStorage.setItem(STORAGE_KEY, id);
}

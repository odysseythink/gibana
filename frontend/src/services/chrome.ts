import { createContext, useContext } from 'react';

export interface Breadcrumb {
  text: string;
  href?: string;
}

export interface ChromeState {
  breadcrumbs: Breadcrumb[];
  setBreadcrumbs: (crumbs: Breadcrumb[]) => void;
  navIsOpen: boolean;
  setNavIsOpen: (open: boolean) => void;
}

export const ChromeContext = createContext<ChromeState | null>(null);
export const useChrome = () => useContext(ChromeContext)!;

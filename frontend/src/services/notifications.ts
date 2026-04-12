import { createContext, useContext } from 'react';

export interface Toast {
  id: string;
  title: string;
  color: 'success' | 'danger' | 'warning';
  text?: string;
}

export interface ToastService {
  addSuccess(msg: string): void;
  addError(error: Error, options?: { title?: string }): void;
  addWarning(msg: string): void;
  removeToast(id: string): void;
}

export const ToastContext = createContext<ToastService | null>(null);
export const useToasts = () => useContext(ToastContext)!;

let toastId = 0;
export function createToastService(setToasts: React.Dispatch<React.SetStateAction<Toast[]>>): ToastService {
  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = String(++toastId);
    setToasts(prev => [...prev, { ...toast, id }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
  };

  return {
    addSuccess: (msg: string) => addToast({ title: msg, color: 'success' }),
    addError: (error: Error, options?: { title?: string }) =>
      addToast({ title: options?.title || 'Error', text: error.message, color: 'danger' }),
    addWarning: (msg: string) => addToast({ title: msg, color: 'warning' }),
    removeToast: (id: string) => setToasts(prev => prev.filter(t => t.id !== id)),
  };
}

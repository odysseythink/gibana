// frontend/src/core/app-shell.tsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Chrome } from './Chrome';
import type { Toast } from '../services/notifications';
import type { PluginRegistry } from './plugin-registry';

interface AppShellProps {
  registry: PluginRegistry;
  toasts: Toast[];
  onDismissToast: (id: string) => void;
}

export function AppShell({ registry, toasts, onDismissToast }: AppShellProps) {
  const allRoutes = registry.getRoutes();
  const chromelessRoutes = allRoutes.filter((r) => r.chromeless);
  const chromeRoutes = allRoutes.filter((r) => !r.chromeless);

  return (
    <Routes>
      {/* Chromeless routes rendered at top level (no Chrome shell) */}
      {chromelessRoutes.map((route) => {
        const Component = route.component as React.ComponentType;
        return (
          <Route
            key={route.path}
            path={route.path}
            element={<Component />}
          />
        );
      })}

      {/* Chrome-wrapped routes */}
      <Route
        element={
          <Chrome
            registry={registry}
            toasts={toasts}
            onDismissToast={onDismissToast}
          />
        }
      >
        <Route path="/" element={<Navigate to="/app/home" replace />} />
        {chromeRoutes.map((route) => {
          const Component = route.component as React.ComponentType;
          return (
            <Route
              key={route.path}
              path={route.path}
              element={<Component />}
            />
          );
        })}
      </Route>
    </Routes>
  );
}

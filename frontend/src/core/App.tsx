// frontend/src/core/App.tsx
import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { EuiLoadingSpinner } from '@elastic/eui';
import { Chrome } from './Chrome';
import { Toast, ToastContext, createToastService } from '../services/notifications';
import { ChromeContext, ChromeState, Breadcrumb } from '../services/chrome';
import { SpaceContext, loadInitialSpace, persistCurrentSpace } from '../services/spaces';
import { http } from '../services/http';

const LoginPage = lazy(() => import('../plugins/login/LoginPage'));
const HomePage = lazy(() => import('../plugins/home/HomePage'));
const DataViewList = lazy(() => import('../plugins/data_views/DataViewList'));
const DataViewEditor = lazy(() => import('../plugins/data_views/DataViewEditor'));
const DiscoverPage = lazy(() => import('../plugins/discover/DiscoverPage'));
const DevToolsPage = lazy(() => import('../plugins/dev_tools/DevToolsPage'));
const IndexListPage = lazy(() => import('../plugins/index_management/IndexListPage'));
const TemplatesPage = lazy(() => import('../plugins/index_management/TemplatesPage'));
const SpacesPage = lazy(() => import('../plugins/spaces/SpacesPage'));
const SavedObjectsPage = lazy(() => import('../plugins/saved_objects/SavedObjectsPage'));
const VisualizeListPage = lazy(() => import('../plugins/visualize/VisualizeListPage'));
const VisBuilderPage = lazy(() => import('../plugins/visualize/VisBuilderPage'));
const DashboardListPage = lazy(() => import('../plugins/dashboard/DashboardListPage'));
const DashboardPage = lazy(() => import('../plugins/dashboard/DashboardPage'));
const AdvancedSettingsPage = lazy(() => import('../plugins/stack_management/AdvancedSettingsPage'));
const UsersPage = lazy(() => import('../plugins/stack_management/UsersPage'));
const RolesPage = lazy(() => import('../plugins/stack_management/RolesPage'));
const MonitoringPage = lazy(() => import('../plugins/stack_management/MonitoringPage'));
const RulesListPage = lazy(() => import('../plugins/alerts/RulesListPage'));
const RuleEditorPage = lazy(() => import('../plugins/alerts/RuleEditorPage'));
const LogsExplorerPage = lazy(() => import('../plugins/logs/LogsExplorerPage'));
const MonitorsListPage = lazy(() => import('../plugins/uptime/MonitorsListPage'));
const MonitorEditorPage = lazy(() => import('../plugins/uptime/MonitorEditorPage'));
const MonitorDetailPage = lazy(() => import('../plugins/uptime/MonitorDetailPage'));
const CasesListPage = lazy(() => import('../plugins/cases/CasesListPage'));
const CaseEditorPage = lazy(() => import('../plugins/cases/CaseEditorPage'));
const CaseDetailPage = lazy(() => import('../plugins/cases/CaseDetailPage'));

export function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastService = React.useMemo(() => createToastService(setToasts), []);

  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
  const [navIsOpen, setNavIsOpen] = useState(true);
  const chromeState: ChromeState = { breadcrumbs, setBreadcrumbs, navIsOpen, setNavIsOpen };

  const [currentSpace, setCurrentSpaceState] = useState<string>(loadInitialSpace);

  useEffect(() => {
    http.setCurrentSpace(currentSpace);
  }, [currentSpace]);

  const setCurrentSpace = (id: string) => {
    persistCurrentSpace(id);
    setCurrentSpaceState(id);
  };

  return (
    <SpaceContext.Provider value={{ current: currentSpace, setCurrent: setCurrentSpace }}>
      <ToastContext.Provider value={toastService}>
        <ChromeContext.Provider value={chromeState}>
          <Suspense fallback={<EuiLoadingSpinner size="xl" />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<Chrome toasts={toasts} onDismissToast={(id) => toastService.removeToast(id)} />}>
                <Route path="/" element={<Navigate to="/app/home" replace />} />
                <Route path="/app/home" element={<HomePage />} />
                <Route path="/app/discover" element={<DiscoverPage />} />
                <Route path="/app/dev_tools" element={<DevToolsPage />} />
                <Route path="/app/management/kibana/dataViews" element={<DataViewList />} />
                <Route path="/app/management/kibana/dataViews/create" element={<DataViewEditor />} />
                <Route path="/app/management/kibana/dataViews/:id" element={<DataViewEditor />} />
                <Route path="/app/management/data/index_management" element={<IndexListPage />} />
                <Route path="/app/management/data/index_management/templates" element={<TemplatesPage />} />
                <Route path="/app/management/kibana/spaces" element={<SpacesPage />} />
                <Route path="/app/management/kibana/objects" element={<SavedObjectsPage />} />
                <Route path="/app/visualize" element={<VisualizeListPage />} />
                <Route path="/app/visualize/edit/:id" element={<VisBuilderPage />} />
                <Route path="/app/dashboards" element={<DashboardListPage />} />
                <Route path="/app/dashboards/view/:id" element={<DashboardPage mode="view" />} />
                <Route path="/app/dashboards/edit/:id" element={<DashboardPage mode="edit" />} />
                <Route path="/app/management/kibana/settings" element={<AdvancedSettingsPage />} />
                <Route path="/app/management/security/users" element={<UsersPage />} />
                <Route path="/app/management/security/roles" element={<RolesPage />} />
                <Route path="/app/management/monitoring" element={<MonitoringPage />} />
                <Route path="/app/alerts" element={<RulesListPage />} />
                <Route path="/app/alerts/edit/:id" element={<RuleEditorPage />} />
                <Route path="/app/observability/logs" element={<LogsExplorerPage />} />
                <Route path="/app/observability/uptime" element={<MonitorsListPage />} />
                <Route path="/app/observability/uptime/edit/:id" element={<MonitorEditorPage />} />
                <Route path="/app/observability/uptime/:id" element={<MonitorDetailPage />} />
                <Route path="/app/cases" element={<CasesListPage />} />
                <Route path="/app/cases/edit/:id" element={<CaseEditorPage />} />
                <Route path="/app/cases/:id" element={<CaseDetailPage />} />
              </Route>
            </Routes>
          </Suspense>
        </ChromeContext.Provider>
      </ToastContext.Provider>
    </SpaceContext.Provider>
  );
}

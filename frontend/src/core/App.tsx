// frontend/src/core/App.tsx
import React, { Suspense, useState, useEffect, useMemo } from 'react';
import { Navigate } from 'react-router-dom';
import { EuiLoadingSpinner } from '@elastic/eui';
import { AppShell } from './app-shell';
import { Toast, ToastContext, createToastService } from '../services/notifications';
import { ChromeContext, ChromeState, Breadcrumb } from '../services/chrome';
import { SpaceContext, loadInitialSpace, persistCurrentSpace } from '../services/spaces';
import { http } from '../services/http';
import { PluginRegistry } from './plugin-registry';

// Plugin definitions
import { dataPlugin } from '../plugins/data';
import { expressionsPlugin } from '../plugins/expressions';
import { embeddablePlugin } from '../plugins/embeddable';
import { uiActionsPlugin } from '../plugins/ui_actions';
import { homePlugin } from '../plugins/home/index';
import { loginPlugin } from '../plugins/login/index';
import { discoverPlugin } from '../plugins/discover/index';
import { dashboardPlugin } from '../plugins/dashboard/index';
import { visualizePlugin } from '../plugins/visualize/index';
import { devToolsPlugin } from '../plugins/dev_tools/index';
import { dataViewsPlugin } from '../plugins/data_views/index';
import { indexManagementPlugin } from '../plugins/index_management/index';
import { savedObjectsPlugin } from '../plugins/saved_objects/index';
import { spacesPlugin } from '../plugins/spaces/index';
import { stackManagementPlugin } from '../plugins/stack_management/index';
import { alertsPlugin } from '../plugins/alerts/index';
import { logsPlugin } from '../plugins/logs/index';
import { uptimePlugin } from '../plugins/uptime/index';
import { casesPlugin } from '../plugins/cases/index';
import { inspectorPlugin } from '../plugins/inspector/index';
import { unifiedSearchPlugin } from '../plugins/unified_search/index';
import { lensPlugin } from '../plugins/lens';
import { esqlPlugin } from '../plugins/esql';
import { controlsPlugin } from '../plugins/controls';
import { chartExpressionsPlugin } from '../plugins/chart_expressions';
import { canvasPlugin } from '../plugins/canvas';
import { mapsPlugin } from '../plugins/maps';
import { drilldownsPlugin } from '../plugins/drilldowns';
import { linksPlugin } from '../plugins/links';
import { eventAnnotationsPlugin } from '../plugins/event_annotations';
import { imageEmbeddablePlugin } from '../plugins/image_embeddable';
import { ilmPlugin } from '../plugins/ilm/index';
import { transformsPlugin } from '../plugins/transforms/index';
import { rollupsPlugin } from '../plugins/rollups/index';
import { ingestPipelinesPlugin } from '../plugins/ingest_pipelines/index';
import { snapshotRestorePlugin } from '../plugins/snapshot_restore/index';
import { ccrPlugin } from '../plugins/ccr/index';
import { remoteClustersPlugin } from '../plugins/remote_clusters/index';
import { reindexPlugin } from '../plugins/reindex/index';
import { actionsPlugin } from '../plugins/actions/index';
import { watcherPlugin } from '../plugins/watcher/index';
import { maintenanceWindowsPlugin } from '../plugins/maintenance_windows/index';
import { triggersActionsUiPlugin } from '../plugins/triggers_actions_ui/index';
import { apmPlugin } from '../plugins/apm/index';
import { infraPlugin } from '../plugins/infra/index';
import { sloPlugin } from '../plugins/slo/index';
import { profilingPlugin } from '../plugins/profiling/index';
import { syntheticsPlugin } from '../plugins/synthetics/index';
import { observabilityPlugin } from '../plugins/observability/index';
import { observabilityOnboardingPlugin } from '../plugins/observability_onboarding/index';
import { uxPlugin } from '../plugins/ux/index';
import { securitySolutionPlugin } from '../plugins/security_solution/index';
import { cloudSecurityPlugin } from '../plugins/cloud_security/index';
import { kubernetesSecurityPlugin } from '../plugins/kubernetes_security/index';
import { sessionViewPlugin } from '../plugins/session_view/index';
import { listsPlugin } from '../plugins/lists/index';
import { enterpriseSearchPlugin } from '../plugins/enterprise_search/index';
import { searchPlaygroundPlugin } from '../plugins/search_playground/index';
import { searchQueryRulesPlugin } from '../plugins/search_query_rules/index';
import { searchSynonymsPlugin } from '../plugins/search_synonyms/index';
import { searchNotebooksPlugin } from '../plugins/search_notebooks/index';
import { searchInferencePlugin } from '../plugins/search_inference/index';
import { searchNavPlugin } from '../plugins/search_nav/index';
import { searchAssistantPlugin } from '../plugins/search_assistant/index';
// Wave 11: Admin & Ops
import { reportingPlugin } from '../plugins/reporting/index';
import { licensingPlugin } from '../plugins/licensing/index';
import { monitoringFullPlugin } from '../plugins/monitoring_full/index';
import { upgradeAssistantPlugin } from '../plugins/upgrade_assistant/index';
import { logstashPlugin } from '../plugins/logstash/index';
import { grokDebuggerPlugin } from '../plugins/grok_debugger/index';
import { painlessLabPlugin } from '../plugins/painless_lab/index';
import { searchProfilerPlugin } from '../plugins/search_profiler/index';
import { bannersPlugin } from '../plugins/banners/index';
import { dataUsagePlugin } from '../plugins/data_usage/index';
// Wave 12: Polish & Parity
import { newsfeedPlugin } from '../plugins/newsfeed/index';
import { telemetryPlugin } from '../plugins/telemetry/index';
import { savedObjectsTaggingPlugin } from '../plugins/saved_objects_tagging/index';
import { sharePlugin } from '../plugins/share/index';
import { globalSearchPlugin } from '../plugins/global_search/index';
import { workplaceAIPlugin } from '../plugins/workplace_ai/index';
// Wave 9: ML & AI
import { mlPlugin } from '../plugins/ml/index';
import { aiopsPlugin } from '../plugins/aiops/index';
import { aiAssistantPlugin } from '../plugins/ai_assistant/index';
import { inferencePlugin } from '../plugins/inference/index';
// Wave 10: Fleet & Integrations
import { fleetPlugin } from '../plugins/fleet/index';
import { integrationsPlugin } from '../plugins/integrations/index';
import { fileUploadPlugin } from '../plugins/file_upload/index';
import { sampleDataPlugin } from '../plugins/sample_data/index';

// Build and setup the registry once (module-level singleton)
const registry = new PluginRegistry();
registry.register(expressionsPlugin);
registry.register(embeddablePlugin);
registry.register(uiActionsPlugin);
registry.register(dataPlugin);
registry.register(homePlugin);
registry.register(loginPlugin);
registry.register(discoverPlugin);
registry.register(dashboardPlugin);
registry.register(visualizePlugin);
registry.register(devToolsPlugin);
registry.register(dataViewsPlugin);
registry.register(indexManagementPlugin);
registry.register(savedObjectsPlugin);
registry.register(spacesPlugin);
registry.register(stackManagementPlugin);
registry.register(alertsPlugin);
registry.register(logsPlugin);
registry.register(uptimePlugin);
registry.register(casesPlugin);
registry.register(inspectorPlugin);
registry.register(unifiedSearchPlugin);
registry.register(lensPlugin);
registry.register(esqlPlugin);
registry.register(controlsPlugin);
registry.register(chartExpressionsPlugin);
registry.register(canvasPlugin);
registry.register(mapsPlugin);
registry.register(drilldownsPlugin);
registry.register(linksPlugin);
registry.register(eventAnnotationsPlugin);
registry.register(imageEmbeddablePlugin);
registry.register(ilmPlugin);
registry.register(transformsPlugin);
registry.register(rollupsPlugin);
registry.register(ingestPipelinesPlugin);
registry.register(snapshotRestorePlugin);
registry.register(ccrPlugin);
registry.register(remoteClustersPlugin);
registry.register(reindexPlugin);
registry.register(actionsPlugin);
registry.register(watcherPlugin);
registry.register(maintenanceWindowsPlugin);
registry.register(triggersActionsUiPlugin);
registry.register(apmPlugin);
registry.register(infraPlugin);
registry.register(sloPlugin);
registry.register(profilingPlugin);
registry.register(syntheticsPlugin);
registry.register(observabilityPlugin);
registry.register(observabilityOnboardingPlugin);
registry.register(uxPlugin);
registry.register(securitySolutionPlugin);
registry.register(cloudSecurityPlugin);
registry.register(kubernetesSecurityPlugin);
registry.register(sessionViewPlugin);
registry.register(listsPlugin);
registry.register(enterpriseSearchPlugin);
registry.register(searchPlaygroundPlugin);
registry.register(searchQueryRulesPlugin);
registry.register(searchSynonymsPlugin);
registry.register(searchNotebooksPlugin);
registry.register(searchInferencePlugin);
registry.register(searchNavPlugin);
registry.register(searchAssistantPlugin);
// Wave 11: Admin & Ops
registry.register(reportingPlugin);
registry.register(licensingPlugin);
registry.register(monitoringFullPlugin);
registry.register(upgradeAssistantPlugin);
registry.register(logstashPlugin);
registry.register(grokDebuggerPlugin);
registry.register(painlessLabPlugin);
registry.register(searchProfilerPlugin);
registry.register(bannersPlugin);
registry.register(dataUsagePlugin);
// Wave 12: Polish & Parity
registry.register(newsfeedPlugin);
registry.register(telemetryPlugin);
registry.register(savedObjectsTaggingPlugin);
registry.register(sharePlugin);
registry.register(globalSearchPlugin);
registry.register(workplaceAIPlugin);
// Wave 9: ML & AI
registry.register(mlPlugin);
registry.register(aiopsPlugin);
registry.register(aiAssistantPlugin);
registry.register(inferencePlugin);
// Wave 10: Fleet & Integrations
registry.register(fleetPlugin);
registry.register(integrationsPlugin);
registry.register(fileUploadPlugin);
registry.register(sampleDataPlugin);

registry.setup({ http });

export function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastService = useMemo(() => createToastService(setToasts), []);

  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
  const [navIsOpen, setNavIsOpen] = useState(true);
  const chromeState: ChromeState = { breadcrumbs, setBreadcrumbs, navIsOpen, setNavIsOpen };

  const [currentSpace, setCurrentSpaceState] = useState<string>(loadInitialSpace);

  useEffect(() => {
    http.setCurrentSpace(currentSpace);
  }, [currentSpace]);

  // Start the registry once after mount (when services are available)
  useEffect(() => {
    registry.start({
      http,
      notifications: toastService,
      chrome: chromeState,
      spaces: { current: currentSpace, setCurrent: setCurrentSpace },
      plugins: {},
    });
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCurrentSpace = (id: string) => {
    persistCurrentSpace(id);
    setCurrentSpaceState(id);
  };

  return (
    <SpaceContext.Provider value={{ current: currentSpace, setCurrent: setCurrentSpace }}>
      <ToastContext.Provider value={toastService}>
        <ChromeContext.Provider value={chromeState}>
          <Suspense fallback={<EuiLoadingSpinner size="xl" />}>
            <AppShell
              registry={registry}
              toasts={toasts}
              onDismissToast={(id) => toastService.removeToast(id)}
            />
          </Suspense>
        </ChromeContext.Provider>
      </ToastContext.Provider>
    </SpaceContext.Provider>
  );
}

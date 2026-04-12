import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const OnboardingPage = lazy(() => import('./onboarding_page'));

export const observabilityOnboardingPlugin: PluginDefinition = {
  id: 'observability_onboarding',
  title: 'Observability Onboarding',
  dependencies: [],
  routes: [
    { path: '/app/observabilityOnboarding', component: OnboardingPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};

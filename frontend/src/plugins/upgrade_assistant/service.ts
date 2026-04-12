// frontend/src/plugins/upgrade_assistant/service.ts
import { http } from '../../services/http';

export async function getUpgradeStatus(): Promise<any> {
  return http.fetch('/api/upgrade_assistant/status');
}

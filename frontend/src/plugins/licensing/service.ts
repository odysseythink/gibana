// frontend/src/plugins/licensing/service.ts
import { http } from '../../services/http';

export interface LicenseInfo {
  license?: {
    uid?: string;
    type?: string;
    status?: string;
    expiry_date?: string;
    expiry_date_in_millis?: number;
    issued_to?: string;
    issuer?: string;
    start_date_in_millis?: number;
    max_nodes?: number;
    max_resource_units?: number;
  };
}

export async function getLicenseInfo(): Promise<LicenseInfo> {
  return http.fetch<LicenseInfo>('/api/licensing/info');
}

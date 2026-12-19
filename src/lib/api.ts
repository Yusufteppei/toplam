import type {
  AdminContextCorrelations,
  AdminOverview,
  AdminPrescriptionIntelligence,
  FacilityPrescriptionHistory,
  FacilityOverview,
  MetaResponse,
  PatientResponse,
  SyncResponse,
} from '../types';

export interface AdminQuery {
  months?: number;
  stateCode?: string;
  lgaCode?: string;
  diseaseCode?: string;
  sex?: string;
  ageBand?: string;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function queryString(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const value = search.toString();
  return value ? `?${value}` : '';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      'The server could not be reached. Your work is safe on this device and will sync when the connection returns.',
      0,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed with status ${response.status}.`;
    throw new ApiError(
      message,
      response.status,
      typeof data === 'object' && data && 'details' in data
        ? (data as { details: unknown }).details
        : undefined,
    );
  }

  return data as T;
}

export function getMeta(): Promise<MetaResponse> {
  return request<MetaResponse>('/api/meta');
}

export function getAdminOverview(query: AdminQuery = {}): Promise<AdminOverview> {
  return request<AdminOverview>(
    `/api/admin/overview${queryString(query as Record<string, string | number | undefined>)}`,
  );
}

export function getAdminContextCorrelations(
  query: Pick<AdminQuery, 'months' | 'diseaseCode'> = {},
): Promise<AdminContextCorrelations> {
  return request<AdminContextCorrelations>(
    `/api/admin/context-correlations${queryString({
      months: query.months,
      diseaseCode: query.diseaseCode,
    })}`,
  );
}

export function getAdminPrescriptionIntelligence(
  query: {
    months?: number;
    diseaseCode?: string;
    medicationCode?: string;
  } = {},
): Promise<AdminPrescriptionIntelligence> {
  return request<AdminPrescriptionIntelligence>(
    `/api/admin/prescription-intelligence${queryString({
      months: query.months,
      diseaseCode: query.diseaseCode,
      medicationCode: query.medicationCode,
    })}`,
  );
}

export function adminExportUrl(
  query: AdminQuery = {},
  format: 'csv' | 'json' = 'csv',
): string {
  return `/api/admin/export${queryString({
    ...(query as Record<string, string | number | undefined>),
    format,
  })}`;
}

export function getFacilityOverview(facilityId: string): Promise<FacilityOverview> {
  return request<FacilityOverview>(
    `/api/facilities/${encodeURIComponent(facilityId)}/overview`,
  );
}

export function getFacilityPatients(
  facilityId: string,
  search = '',
): Promise<PatientResponse> {
  return request<PatientResponse>(
    `/api/facilities/${encodeURIComponent(facilityId)}/patients${queryString({
      search,
      limit: 60,
    })}`,
  );
}

export function getFacilityPrescriptionHistory(
  facilityId: string,
  search = '',
): Promise<FacilityPrescriptionHistory> {
  return request<FacilityPrescriptionHistory>(
    `/api/facilities/${encodeURIComponent(facilityId)}/prescription-history${queryString({
      search,
      limit: 120,
    })}`,
  );
}

export function postSync(
  facilityId: string,
  items: Array<{ id: string; payload: unknown }>,
  batch?: {
    source: string;
    fileLabel: string;
    totalRows: number;
    mappedRows?: number;
  },
): Promise<SyncResponse> {
  return request<SyncResponse>(
    `/api/facilities/${encodeURIComponent(facilityId)}/sync`,
    {
      method: 'POST',
      body: JSON.stringify({ items, batch }),
    },
  );
}

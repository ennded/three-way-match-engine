import { getToken, clearToken } from './auth';
import type {
  DocumentListEntry,
  DocumentType,
  GrnDoc,
  InvoiceDoc,
  MatchResult,
  PurchaseOrderDoc,
  SkuMaster,
  SummaryResult,
  UploadResult,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4100';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData) && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    clearToken();
    if (typeof window !== 'undefined') window.location.href = '/login';
    throw new ApiError(401, 'Session expired, please log in again');
  }

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    let details: unknown;
    try {
      const body = await res.json();
      message = body.error || message;
      details = body.details;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(res.status, message, details);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  login(): Promise<{ token: string }> {
    return request('/auth/login', { method: 'POST' });
  },

  uploadDocument(documentType: DocumentType, file: File): Promise<UploadResult> {
    const form = new FormData();
    form.append('documentType', documentType);
    form.append('file', file);
    return request('/documents/upload', { method: 'POST', body: form });
  },

  listDocuments(params: { type?: DocumentType; poNumber?: string } = {}): Promise<
    DocumentListEntry<PurchaseOrderDoc | GrnDoc | InvoiceDoc>[]
  > {
    const qs = new URLSearchParams();
    if (params.type) qs.set('type', params.type);
    if (params.poNumber) qs.set('poNumber', params.poNumber);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/documents${suffix}`);
  },

  async fetchFileBlob(id: string): Promise<{ blobUrl: string; mimeType: string }> {
    const token = getToken();
    const headers = new Headers();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const res = await fetch(`${API_BASE_URL}/documents/${id}/file`, { headers });
    if (!res.ok) throw new ApiError(res.status, 'Could not load the original file');
    const blob = await res.blob();
    return { blobUrl: URL.createObjectURL(blob), mimeType: blob.type };
  },

  getMatch(poNumber: string): Promise<MatchResult> {
    return request(`/match/${encodeURIComponent(poNumber)}`);
  },

  getSummary(poNumber: string): Promise<SummaryResult> {
    return request(`/summary/${encodeURIComponent(poNumber)}`);
  },

  listSkuMasters(): Promise<SkuMaster[]> {
    return request('/masters/sku');
  },

  createSkuMaster(payload: Partial<SkuMaster>): Promise<SkuMaster> {
    return request('/masters/sku', { method: 'POST', body: JSON.stringify(payload) });
  },

  updateSkuMaster(id: string, payload: Partial<SkuMaster>): Promise<SkuMaster> {
    return request(`/masters/sku/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  deleteSkuMaster(id: string): Promise<void> {
    return request(`/masters/sku/${id}`, { method: 'DELETE' });
  },
};

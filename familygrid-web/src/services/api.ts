import {
  Brand,
  FamilyMember,
  HealthResponse,
  Measurement,
  MembersResponse,
  NoteItem,
  Purchase,
  SavedSize,
  SearchResponse,
} from '../types/api';

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

async function fetchJson<T>(
  url: string,
  options?: RequestInit,
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errMsg =
      (data && typeof data.error === 'string' && data.error) ||
      text ||
      `HTTP ${response.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const getHealth = (baseUrl: string, token?: string | null) =>
  fetchJson<HealthResponse>(`${baseUrl}/api/health`, undefined, token);

// Members
export const getMembers = (baseUrl: string, token?: string | null) =>
  fetchJson<MembersResponse>(`${baseUrl}/api/members`, undefined, token);

export const createMember = (
  baseUrl: string,
  payload: {
    userId: string;
    fullName: string;
    relationship: string;
    gender?: string;
    birthDate?: string;
    email?: string;
  },
  token?: string | null
) =>
  fetchJson<FamilyMember>(
    `${baseUrl}/api/members`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const updateMember = (
  baseUrl: string,
  id: string,
  payload: {
    fullName: string;
    relationship: string;
    gender?: string;
    birthDate?: string;
    email?: string;
  },
  token?: string | null
) =>
  fetchJson<FamilyMember>(
    `${baseUrl}/api/members/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const deleteMember = (baseUrl: string, id: string, token?: string | null) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/members/${id}`,
    { method: 'DELETE' },
    token
  );

// Measurements
export const getMeasurements = (
  baseUrl: string,
  token?: string | null,
  memberId?: string
) =>
  fetchJson<Measurement[]>(
    memberId
      ? `${baseUrl}/api/measurements?memberId=${encodeURIComponent(memberId)}`
      : `${baseUrl}/api/measurements`,
    undefined,
    token
  );

export const createMeasurement = (
  baseUrl: string,
  payload: {
    familyMemberId: string;
    category: string;
    measurementType: string;
    value: number;
    unit: string;
    source?: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<Measurement>(
    `${baseUrl}/api/measurements`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const deleteMeasurement = (
  baseUrl: string,
  id: string,
  token?: string | null
) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/measurements/${id}`,
    { method: 'DELETE' },
    token
  );

export const updateMeasurement = (
  baseUrl: string,
  id: string,
  payload: {
    category: string;
    measurementType: string;
    value: number;
    unit: string;
    source?: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<Measurement>(
    `${baseUrl}/api/measurements/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

// Brands
export const getBrands = (baseUrl: string, token?: string | null) =>
  fetchJson<Brand[]>(`${baseUrl}/api/brands`, undefined, token);

export const createBrand = (
  baseUrl: string,
  payload: { name: string; category: string; countryCode?: string; websiteUrl?: string },
  token?: string | null
) =>
  fetchJson<Brand>(
    `${baseUrl}/api/brands`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const updateBrand = (
  baseUrl: string,
  id: string,
  payload: { name: string; category: string; countryCode?: string; websiteUrl?: string },
  token?: string | null
) =>
  fetchJson<Brand>(
    `${baseUrl}/api/brands/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const deleteBrand = (baseUrl: string, id: string, token?: string | null) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/brands/${id}`,
    { method: 'DELETE' },
    token
  );

// Sizes
export const getSizes = (baseUrl: string, token?: string | null) =>
  fetchJson<SavedSize[]>(`${baseUrl}/api/sizes`, undefined, token);

export const createSize = (
  baseUrl: string,
  payload: {
    familyMemberId: string;
    brandId: string;
    category: string;
    sizeLabel: string;
    fitPreference: string;
    confidence: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<SavedSize>(
    `${baseUrl}/api/sizes`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const updateSize = (
  baseUrl: string,
  id: string,
  payload: {
    brandId: string;
    category: string;
    sizeLabel: string;
    fitPreference: string;
    confidence: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<SavedSize>(
    `${baseUrl}/api/sizes/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const deleteSize = (baseUrl: string, id: string, token?: string | null) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/sizes/${id}`,
    { method: 'DELETE' },
    token
  );

// Purchases
export const getPurchases = (baseUrl: string, token?: string | null) =>
  fetchJson<Purchase[]>(`${baseUrl}/api/purchases`, undefined, token);

export const createPurchase = (
  baseUrl: string,
  payload: {
    familyMemberId: string;
    brandId?: string;
    itemName: string;
    category: string;
    sizeLabel?: string;
    price?: number;
    currency?: string;
    purchasedAt?: string;
    storeName?: string;
    fitRating?: number;
    status?: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<Purchase>(
    `${baseUrl}/api/purchases`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const updatePurchase = (
  baseUrl: string,
  id: string,
  payload: {
    brandId?: string;
    itemName: string;
    category: string;
    sizeLabel?: string;
    price?: number;
    currency?: string;
    purchasedAt?: string;
    storeName?: string;
    fitRating?: number;
    status?: string;
    notes?: string;
  },
  token?: string | null
) =>
  fetchJson<Purchase>(
    `${baseUrl}/api/purchases/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const deletePurchase = (baseUrl: string, id: string, token?: string | null) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/purchases/${id}`,
    { method: 'DELETE' },
    token
  );

// Notes
export const getNotes = (baseUrl: string, token?: string | null) =>
  fetchJson<NoteItem[]>(`${baseUrl}/api/notes`, undefined, token);

export const createNote = (
  baseUrl: string,
  payload: {
    userId: string;
    familyMemberId?: string;
    title?: string;
    content: string;
  },
  token?: string | null
) =>
  fetchJson<NoteItem>(
    `${baseUrl}/api/notes`,
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );

export const updateNote = (
  baseUrl: string,
  id: string,
  payload: {
    familyMemberId?: string;
    title?: string;
    content: string;
  },
  token?: string | null
) =>
  fetchJson<NoteItem>(
    `${baseUrl}/api/notes/${id}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    token
  );

export const deleteNote = (baseUrl: string, id: string, token?: string | null) =>
  fetchJson<{ deleted: boolean; id: string }>(
    `${baseUrl}/api/notes/${id}`,
    { method: 'DELETE' },
    token
  );

// Global Search (real PostgreSQL backend)
export const searchAll = (
  baseUrl: string,
  query: string,
  type: 'all' | 'members' | 'brands' | 'sizes' | 'purchases' = 'all',
  token?: string | null
) => {
  const params = new URLSearchParams();
  params.set('q', query);
  params.set('type', type);
  return fetchJson<SearchResponse>(
    `${baseUrl}/api/search?${params.toString()}`,
    undefined,
    token
  );
};

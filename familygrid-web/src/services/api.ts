import { EventsResponse, FamilyMember, HealthResponse, MembersResponse } from '../types/api';

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export function getHealth(baseUrl: string): Promise<HealthResponse> {
  return fetchJson<HealthResponse>(`${baseUrl}/api/health`);
}

export function getMembers(baseUrl: string): Promise<MembersResponse> {
  return fetchJson<MembersResponse>(`${baseUrl}/api/members`);
}

export function createMember(
  baseUrl: string,
  payload: { fullName: string; role: string; email?: string }
): Promise<FamilyMember> {
  return fetchJson<FamilyMember>(`${baseUrl}/api/members`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getEvents(baseUrl: string): Promise<EventsResponse> {
  return fetchJson<EventsResponse>(`${baseUrl}/api/events`);
}

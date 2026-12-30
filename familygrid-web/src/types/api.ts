export interface HealthResponse {
  status: string;
  service: string;
  database: 'connected' | 'disconnected' | string;
  message: string;
  timestamp: string;
}

export interface FamilyMember {
  id: number;
  fullName: string;
  role: string;
  email?: string | null;
}

export interface MembersResponse {
  source: 'postgres' | 'fallback' | string;
  members: FamilyMember[];
}

export interface FamilyEvent {
  id: number;
  title: string;
  eventDate: string;
  location?: string | null;
  notes?: string | null;
}

export interface EventsResponse {
  source: 'postgres' | 'fallback' | string;
  events: FamilyEvent[];
}

export type TabKey = 'home' | 'members' | 'events' | 'settings';

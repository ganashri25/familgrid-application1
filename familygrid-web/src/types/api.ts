export interface HealthResponse {
  status: string;
  service: string;
  database: 'connected' | 'disconnected' | string;
  sslMode?: string;
  message: string;
  timestamp: string;
}

export interface FamilyMember {
  id: string;
  userId: string;
  fullName: string;
  relationship: string;
  gender?: string | null;
  birthDate?: string | null;
  email?: string | null;
}

export interface MembersResponse {
  source: 'postgres' | 'fallback' | string;
  members: FamilyMember[];
}

export interface Measurement {
  id: string;
  familyMemberId: string;
  category: string;
  measurementType: string;
  value: number;
  unit: string;
  measuredAt: string;
  source: string;
  notes?: string | null;
}

export interface Brand {
  id: string;
  name: string;
  category: string;
  countryCode?: string | null;
  websiteUrl?: string | null;
}

export interface SavedSize {
  id: string;
  familyMemberId: string;
  brandId: string;
  category: string;
  sizeLabel: string;
  fitPreference: string;
  confidence: string;
  notes?: string | null;
}

export interface Purchase {
  id: string;
  familyMemberId: string;
  brandId?: string | null;
  itemName: string;
  category: string;
  sizeLabel?: string | null;
  price?: number | null;
  currency: string;
  purchasedAt: string;
  storeName?: string | null;
  fitRating?: number | null;
  status: string;
  notes?: string | null;
}

export interface NoteItem {
  id: string;
  userId: string;
  familyMemberId?: string | null;
  brandId?: string | null;
  purchaseId?: string | null;
  title?: string | null;
  content: string;
}

export interface SearchResponse {
  query: string;
  type: string;
  members: FamilyMember[];
  brands: Brand[];
  sizes: SavedSize[];
  purchases: Purchase[];
}

export type TabKey =
  | 'home'
  | 'search'
  | 'members'
  | 'measurements'
  | 'brands'
  | 'sizes'
  | 'purchases'
  | 'notes'
  | 'settings';

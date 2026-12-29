import { api } from "@/lib/api";
import type { Business, BusinessStatus } from "@/types/business";

/**
 * Payload types mirroring `createBusinessSchema` and `updateBusinessSchema`
 * in the backend's `businesses.schemas.ts`.
 */
export interface CreateBusinessPayload {
  name: string;
  slug?: string;
  description?: string;
  email: string;
  phone: string;
  address?: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  timezone?: string;
  currency?: string;
}

export interface UpdateBusinessPayload {
  name?: string;
  slug?: string;
  description?: string | null;
  email?: string;
  phone?: string;
  address?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  timezone?: string;
  currency?: string;
  status?: BusinessStatus;
}

/**
 * Lists all businesses where the currently signed-in user has an ACTIVE membership.
 */
export async function listMyBusinesses(): Promise<Business[]> {
  const { data } = await api.get<Business[]>("/businesses");
  return data;
}

/**
 * Fetches one business workspace by ID (requires active membership).
 */
export async function getBusinessById(businessId: string): Promise<Business> {
  const { data } = await api.get<Business>(`/businesses/${businessId}`);
  return data;
}

/**
 * Creates a new business and automatically assigns the creator as OWNER.
 */
export async function createBusiness(
  payload: CreateBusinessPayload
): Promise<Business> {
  const { data } = await api.post<Business>("/businesses", payload);
  return data;
}

/**
 * Updates business settings (OWNER only).
 * Note: the backend's PATCH response omits `myRole`, so callers should
 * invalidate `["business", businessId]` rather than overwriting the cache directly.
 */
export async function updateBusiness(
  businessId: string,
  payload: UpdateBusinessPayload
): Promise<Omit<Business, "myRole">> {
  const { data } = await api.patch<Omit<Business, "myRole">>(
    `/businesses/${businessId}`,
    payload
  );
  return data;
}

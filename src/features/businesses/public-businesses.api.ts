import { api } from "@/lib/api";
import type {
  PaginatedBusinesses,
  PublicBusinessDetail,
} from "@/types/business";

export interface ListPublicBusinessesParams {
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches a paginated list of active businesses for the public directory.
 * Axios automatically converts `params` into a query string like
 * `/public/businesses?page=1&limit=12&search=barber`.
 */
export async function getPublicBusinesses(
  params: ListPublicBusinessesParams = {}
): Promise<PaginatedBusinesses> {
  const { data } = await api.get<PaginatedBusinesses>("/public/businesses", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 12,
      // Only send `search` when non-empty so the URL stays clean
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    },
  });
  return data;
}

/**
 * Fetches a single active business by its public slug, including its
 * active services, 7-day working hours, and active staff members.
 */
export async function getPublicBusinessBySlug(
  slug: string
): Promise<PublicBusinessDetail> {
  const { data } = await api.get<PublicBusinessDetail>(
    `/public/businesses/${encodeURIComponent(slug)}`
  );
  return data;
}

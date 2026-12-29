/**
 * TypeScript types for the Public Business Directory and Storefront.
 *
 * These mirror the exact JSON shapes returned by:
 * - GET /api/v1/public/businesses
 * - GET /api/v1/public/businesses/:slug
 */

export interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  email: string;
  phone: string;
  address: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  timezone: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedBusinesses {
  data: PublicBusiness[];
  pagination: PaginationMeta;
}

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  /** Prisma Decimal values come back over JSON as strings (e.g. "25.00"). */
  price: string | number;
}

export interface WorkingHour {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  day: string;
  startTime: string | null; // "09:00" or null when closed
  endTime: string | null; // "17:00" or null when closed
  isClosed: boolean;
}

export interface PublicStaff {
  id: string;
  firstName: string;
  lastName: string;
  serviceIds: string[];
}

export interface PublicBusinessDetail extends PublicBusiness {
  services: PublicService[];
  workingHours: WorkingHour[];
  staff: PublicStaff[];
}

export type BusinessRole = "OWNER" | "MANAGER" | "STAFF";
export type BusinessStatus = "ACTIVE" | "SUSPENDED";

/**
 * Authenticated business record returned by:
 * - GET  /api/v1/businesses
 * - POST /api/v1/businesses
 * - GET  /api/v1/businesses/:id
 */
export interface Business extends PublicBusiness {
  status: BusinessStatus;
  myRole: BusinessRole;
}

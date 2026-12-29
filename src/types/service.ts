import type { PaginationMeta } from "@/types/business";

/**
 * TypeScript types for Business Services.
 * Mirrors `src/modules/services/services.service.ts` on the backend.
 */
export type ServiceStatus = "ACTIVE" | "INACTIVE";

export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  /** Prisma Decimal values serialize over JSON as strings (e.g. "35.00"). */
  price: string | number;
  status: ServiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedServices {
  data: Service[];
  pagination: PaginationMeta;
}

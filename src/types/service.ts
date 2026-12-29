import type { PaginationMeta } from "@/types/business";

export type ServiceStatus = "ACTIVE" | "INACTIVE";

/**
 * Service entity returned by `/api/v1/businesses/:id/services`.
 */
export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: string | number;
  status: ServiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedServices {
  data: Service[];
  pagination: PaginationMeta;
}

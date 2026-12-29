import { api } from "@/lib/api";
import type { PaginatedServices, Service, ServiceStatus } from "@/types/service";

export interface ListServicesParams {
  search?: string;
  status?: ServiceStatus;
  page?: number;
  limit?: number;
}

export interface CreateServicePayload {
  name: string;
  description?: string;
  durationMinutes: number;
  price: string | number;
  status?: ServiceStatus;
}

export interface UpdateServicePayload {
  name?: string;
  description?: string | null;
  durationMinutes?: number;
  price?: string | number;
  status?: ServiceStatus;
}

/**
 * Lists services for a business (supports search, status filter, and pagination).
 */
export async function listServices(
  businessId: string,
  params: ListServicesParams = {}
): Promise<PaginatedServices> {
  const { data } = await api.get<PaginatedServices>(
    `/businesses/${businessId}/services`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        ...(params.status ? { status: params.status } : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    }
  );
  return data;
}

/**
 * Creates a new service inside a business (OWNER or MANAGER).
 */
export async function createService(
  businessId: string,
  payload: CreateServicePayload
): Promise<Service> {
  const { data } = await api.post<Service>(
    `/businesses/${businessId}/services`,
    payload
  );
  return data;
}

/**
 * Updates an existing service (OWNER or MANAGER).
 */
export async function updateService(
  businessId: string,
  serviceId: string,
  payload: UpdateServicePayload
): Promise<Service> {
  const { data } = await api.patch<Service>(
    `/businesses/${businessId}/services/${serviceId}`,
    payload
  );
  return data;
}

/**
 * Soft-deactivates a service (`status -> INACTIVE`) so historical appointments
 * stay intact (OWNER or MANAGER).
 */
export async function deactivateService(
  businessId: string,
  serviceId: string
): Promise<Service> {
  const { data } = await api.delete<Service>(
    `/businesses/${businessId}/services/${serviceId}`
  );
  return data;
}

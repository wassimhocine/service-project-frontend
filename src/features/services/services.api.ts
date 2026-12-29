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
 * Lists services for a business with optional search, status filter, and pagination.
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
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    }
  );
  return data;
}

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
 * Soft-deactivates a service (`DELETE /businesses/:id/services/:serviceId`)
 * so historical appointments referencing it remain intact.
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

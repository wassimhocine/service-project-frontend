import { api } from "@/lib/api";
import type { Customer, PaginatedCustomers } from "@/types/customer";

export interface ListCustomersParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateCustomerPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes?: string;
}

export interface UpdateCustomerPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  notes?: string | null;
}

/**
 * Lists customers for a business (supports search across name/email/phone).
 */
export async function listCustomers(
  businessId: string,
  params: ListCustomersParams = {}
): Promise<PaginatedCustomers> {
  const { data } = await api.get<PaginatedCustomers>(
    `/businesses/${businessId}/customers`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    }
  );
  return data;
}

/**
 * Adds a walk-in or manual customer record (OWNER or MANAGER).
 * The backend automatically links `userId` if a registered user shares this email.
 */
export async function createCustomer(
  businessId: string,
  payload: CreateCustomerPayload
): Promise<Customer> {
  const { data } = await api.post<Customer>(
    `/businesses/${businessId}/customers`,
    payload
  );
  return data;
}

/**
 * Updates a customer record (OWNER or MANAGER).
 */
export async function updateCustomer(
  businessId: string,
  customerId: string,
  payload: UpdateCustomerPayload
): Promise<Customer> {
  const { data } = await api.patch<Customer>(
    `/businesses/${businessId}/customers/${customerId}`,
    payload
  );
  return data;
}

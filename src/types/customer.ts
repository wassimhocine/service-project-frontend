import type { PaginationMeta } from "@/types/business";

/**
 * TypeScript types for Business Customers (CRM).
 * Mirrors `src/modules/customers/customers.service.ts` on the backend.
 */
export interface Customer {
  id: string;
  businessId: string;
  /** Non-null when linked to a registered ServiceFlow user account. */
  userId: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedCustomers {
  data: Customer[];
  pagination: PaginationMeta;
}

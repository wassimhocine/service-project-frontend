import type { PaginationMeta, PublicService } from "@/types/business";

/**
 * TypeScript types for Availability and Appointments.
 *
 * Mirrors the JSON shapes returned by:
 * - GET  /api/v1/businesses/:id/availability
 * - GET  /api/v1/businesses/:id/appointments
 * - POST /api/v1/businesses/:id/appointments
 */

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface AvailabilitySlot {
  /** UTC ISO timestamp (e.g. "2026-12-30T14:00:00.000Z") */
  startTime: string;
  endTime: string;
  /** IDs of active staff members free during this slot */
  staffIds: string[];
}

export interface AvailabilityResponse {
  date: string; // "YYYY-MM-DD"
  timezone: string;
  service: Omit<PublicService, "description">;
  staffId?: string;
  slots: AvailabilitySlot[];
}

export interface Appointment {
  id: string;
  businessId: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  price: string | number;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  completedAt: string | null;
  customer: {
    id: string;
    userId: string | null;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
  };
  staff: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
    price: string | number;
  };
}

export interface PaginatedAppointments {
  data: Appointment[];
  pagination: PaginationMeta;
}

/**
 * Appointment returned by `GET /api/v1/auth/me/appointments`, which includes
 * the business display metadata so `/my-appointments` needs only 1 API call.
 */
export interface MyAppointment extends Appointment {
  business: {
    id: string;
    name: string;
    slug: string;
    timezone: string;
    currency: string;
    logoUrl: string | null;
  };
}

export interface PaginatedMyAppointments {
  data: MyAppointment[];
  pagination: PaginationMeta;
}

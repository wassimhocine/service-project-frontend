import { api } from "@/lib/api";
import type {
  Appointment,
  AppointmentStatus,
  AvailabilityResponse,
  PaginatedAppointments,
  PaginatedMyAppointments,
} from "@/types/appointment";

export interface GetAvailabilityParams {
  date: string; // "YYYY-MM-DD"
  serviceId: string;
  staffId?: string; // Omit when customer chooses "Any available staff"
}

export interface CreateAppointmentPayload {
  serviceId: string;
  staffId?: string;
  startTime: string; // UTC ISO string from the chosen AvailabilitySlot
  notes?: string;
  customerId?: string; // Only used later by staff/owners booking for a customer
}

export interface ListAppointmentsParams {
  status?: AppointmentStatus;
  from?: string;
  to?: string;
  staffId?: string;
  customerId?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches available booking time slots for a date + service (and optional staff).
 */
export async function getAvailability(
  businessId: string,
  params: GetAvailabilityParams
): Promise<AvailabilityResponse> {
  const { data } = await api.get<AvailabilityResponse>(
    `/businesses/${businessId}/availability`,
    {
      params: {
        date: params.date,
        serviceId: params.serviceId,
        ...(params.staffId ? { staffId: params.staffId } : {}),
      },
    }
  );
  return data;
}

/**
 * Creates a new appointment. When called by a regular customer, the backend
 * automatically links (or creates) their customer record for this business.
 */
export async function createAppointment(
  businessId: string,
  payload: CreateAppointmentPayload
): Promise<Appointment> {
  const { data } = await api.post<Appointment>(
    `/businesses/${businessId}/appointments`,
    payload
  );
  return data;
}

/**
 * Lists appointments for a business.
 * - For a regular customer: the backend automatically filters to ONLY their own bookings.
 * - For staff/managers/owners: returns assigned or all business appointments.
 */
export async function listAppointments(
  businessId: string,
  params: ListAppointmentsParams = {}
): Promise<PaginatedAppointments> {
  const { data } = await api.get<PaginatedAppointments>(
    `/businesses/${businessId}/appointments`,
    { params }
  );
  return data;
}

/**
 * Lists the signed-in user's own customer bookings across all businesses
 * in a single paginated request (`GET /api/v1/auth/me/appointments`).
 */
export async function listMyAppointments(
  params: Pick<ListAppointmentsParams, "status" | "from" | "to" | "page" | "limit"> = {}
): Promise<PaginatedMyAppointments> {
  const { data } = await api.get<PaginatedMyAppointments>(
    "/auth/me/appointments",
    { params }
  );
  return data;
}

/**
 * Cancels a PENDING or CONFIRMED appointment.
 */
export async function cancelAppointment(
  businessId: string,
  appointmentId: string
): Promise<Appointment> {
  const { data } = await api.post<Appointment>(
    `/businesses/${businessId}/appointments/${appointmentId}/cancel`
  );
  return data;
}

/**
 * Reschedules a PENDING or CONFIRMED appointment to a new start time.
 */
export async function rescheduleAppointment(
  businessId: string,
  appointmentId: string,
  startTime: string
): Promise<Appointment> {
  const { data } = await api.post<Appointment>(
    `/businesses/${businessId}/appointments/${appointmentId}/reschedule`,
    { startTime }
  );
  return data;
}

/**
 * Updates appointment status (e.g. `PENDING -> CONFIRMED`) or notes
 * (OWNER, MANAGER, or assigned STAFF).
 */
export async function updateAppointment(
  businessId: string,
  appointmentId: string,
  payload: { status?: AppointmentStatus; notes?: string | null }
): Promise<Appointment> {
  const { data } = await api.patch<Appointment>(
    `/businesses/${businessId}/appointments/${appointmentId}`,
    payload
  );
  return data;
}

/**
 * Marks a CONFIRMED appointment as COMPLETED (OWNER, MANAGER, or assigned STAFF).
 */
export async function completeAppointment(
  businessId: string,
  appointmentId: string
): Promise<Appointment> {
  const { data } = await api.post<Appointment>(
    `/businesses/${businessId}/appointments/${appointmentId}/complete`
  );
  return data;
}

/**
 * Marks a CONFIRMED appointment as NO_SHOW (OWNER, MANAGER, or assigned STAFF).
 */
export async function markNoShowAppointment(
  businessId: string,
  appointmentId: string
): Promise<Appointment> {
  const { data } = await api.post<Appointment>(
    `/businesses/${businessId}/appointments/${appointmentId}/no-show`
  );
  return data;
}

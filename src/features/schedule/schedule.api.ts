import { api } from "@/lib/api";
import type {
  BusinessWorkingHoursResponse,
  ExceptionType,
  PaginatedExceptions,
  ScheduleException,
} from "@/types/schedule";

export interface WorkingHoursEntryPayload {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime?: string; // "HH:MM"
  endTime?: string; // "HH:MM"
  isClosed: boolean;
}

export interface CreateExceptionPayload {
  staffId?: string | null;
  date: string; // "YYYY-MM-DD"
  type: ExceptionType;
  startTime?: string; // "HH:MM"
  endTime?: string; // "HH:MM"
  reason?: string;
}

export interface ListExceptionsParams {
  from?: string;
  to?: string;
  staffId?: string;
  type?: ExceptionType;
  page?: number;
  limit?: number;
}

/**
 * Fetches the business's normalized 7-day weekly working hours.
 */
export async function getWorkingHours(
  businessId: string
): Promise<BusinessWorkingHoursResponse> {
  const { data } = await api.get<BusinessWorkingHoursResponse>(
    `/businesses/${businessId}/working-hours`
  );
  return data;
}

/**
 * Replaces the business's weekly working hours (OWNER or MANAGER).
 */
export async function updateWorkingHours(
  businessId: string,
  schedule: WorkingHoursEntryPayload[]
): Promise<BusinessWorkingHoursResponse> {
  const { data } = await api.put<BusinessWorkingHoursResponse>(
    `/businesses/${businessId}/working-hours`,
    { schedule }
  );
  return data;
}

/**
 * Lists schedule exceptions (holidays, staff time off, special hours).
 */
export async function listExceptions(
  businessId: string,
  params: ListExceptionsParams = {}
): Promise<PaginatedExceptions> {
  const { data } = await api.get<PaginatedExceptions>(
    `/businesses/${businessId}/exceptions`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.type ? { type: params.type } : {}),
        ...(params.staffId ? { staffId: params.staffId } : {}),
        ...(params.from ? { from: params.from } : {}),
        ...(params.to ? { to: params.to } : {}),
      },
    }
  );
  return data;
}

/**
 * Creates a schedule exception (OWNER or MANAGER).
 */
export async function createException(
  businessId: string,
  payload: CreateExceptionPayload
): Promise<ScheduleException> {
  const { data } = await api.post<ScheduleException>(
    `/businesses/${businessId}/exceptions`,
    payload
  );
  return data;
}

/**
 * Deletes a schedule exception (OWNER or MANAGER).
 */
export async function deleteException(
  businessId: string,
  exceptionId: string
): Promise<void> {
  await api.delete(`/businesses/${businessId}/exceptions/${exceptionId}`);
}

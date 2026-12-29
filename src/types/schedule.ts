import type { PaginationMeta, WorkingHour } from "@/types/business";

/**
 * TypeScript types for Business Working Hours and Schedule Exceptions.
 * Mirrors `src/modules/scheduling/scheduling.service.ts` on the backend.
 */
export interface BusinessWorkingHoursResponse {
  timezone: string;
  schedule: WorkingHour[];
}

export type ExceptionType = "HOLIDAY" | "TIME_OFF" | "SPECIAL_HOURS";

export interface ScheduleException {
  id: string;
  businessId: string;
  /** `null` means a business-wide exception; otherwise scoped to one staff member. */
  staffId: string | null;
  date: string; // "YYYY-MM-DD"
  type: ExceptionType;
  startTime: string | null; // "HH:MM" or null for full day
  endTime: string | null; // "HH:MM" or null for full day
  reason: string | null;
}

export interface PaginatedExceptions {
  data: ScheduleException[];
  pagination: PaginationMeta;
}

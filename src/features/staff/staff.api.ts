import { api } from "@/lib/api";
import type { BusinessRole } from "@/types/business";
import type {
  BusinessMember,
  MembershipStatus,
  PaginatedStaff,
  StaffMember,
} from "@/types/staff";

export interface StaffScheduleEntryPayload {
  dayOfWeek: number;
  startTime?: string;
  endTime?: string;
  isOff: boolean;
}

/**
 * Lists STAFF members (with their assigned services and personal schedules).
 */
export async function listStaff(
  businessId: string,
  params: { search?: string; status?: MembershipStatus; page?: number; limit?: number } = {}
): Promise<PaginatedStaff> {
  const { data } = await api.get<PaginatedStaff>(
    `/businesses/${businessId}/staff`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    }
  );
  return data;
}

export async function addStaff(
  businessId: string,
  payload: { email: string; status?: "INVITED" | "ACTIVE" }
): Promise<StaffMember> {
  const { data } = await api.post<StaffMember>(
    `/businesses/${businessId}/staff`,
    payload
  );
  return data;
}

export async function updateStaffStatus(
  businessId: string,
  staffId: string,
  status: MembershipStatus
): Promise<StaffMember> {
  const { data } = await api.patch<StaffMember>(
    `/businesses/${businessId}/staff/${staffId}`,
    { status }
  );
  return data;
}

/**
 * Replaces the full list of services a staff member is allowed to perform.
 */
export async function assignStaffServices(
  businessId: string,
  staffId: string,
  serviceIds: string[]
): Promise<StaffMember> {
  const { data } = await api.put<StaffMember>(
    `/businesses/${businessId}/staff/${staffId}/services`,
    { serviceIds }
  );
  return data;
}

/**
 * Replaces a staff member's individual weekly schedule.
 */
export async function updateStaffSchedule(
  businessId: string,
  staffId: string,
  schedule: StaffScheduleEntryPayload[]
): Promise<StaffMember> {
  const { data } = await api.put<StaffMember>(
    `/businesses/${businessId}/staff/${staffId}/schedule`,
    { schedule }
  );
  return data;
}

// --- Business Memberships (OWNER / MANAGER / STAFF) ---

export async function listMembers(
  businessId: string
): Promise<BusinessMember[]> {
  const { data } = await api.get<BusinessMember[]>(
    `/businesses/${businessId}/members`
  );
  return data;
}

export async function addMember(
  businessId: string,
  payload: { email: string; role: BusinessRole; status?: MembershipStatus }
): Promise<BusinessMember> {
  const { data } = await api.post<BusinessMember>(
    `/businesses/${businessId}/members`,
    payload
  );
  return data;
}

export async function updateMember(
  businessId: string,
  memberId: string,
  payload: { role?: BusinessRole; status?: MembershipStatus }
): Promise<BusinessMember> {
  const { data } = await api.patch<BusinessMember>(
    `/businesses/${businessId}/members/${memberId}`,
    payload
  );
  return data;
}

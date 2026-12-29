import { api } from "@/lib/api";
import type { BusinessRole } from "@/types/business";
import type {
  BusinessMember,
  MembershipStatus,
  PaginatedStaff,
  StaffMember,
} from "@/types/staff";

export interface ListStaffParams {
  search?: string;
  status?: MembershipStatus;
  page?: number;
  limit?: number;
}

export interface AddMemberPayload {
  email: string;
  role: BusinessRole;
  status?: MembershipStatus;
}

export interface UpdateMemberPayload {
  role?: BusinessRole;
  status?: MembershipStatus;
}

export interface StaffScheduleEntry {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime?: string; // "HH:MM"
  endTime?: string; // "HH:MM"
  isOff: boolean;
}

/**
 * Lists all members (`OWNER`, `MANAGER`, `STAFF`) belonging to a business.
 */
export async function listMembers(
  businessId: string
): Promise<BusinessMember[]> {
  const { data } = await api.get<BusinessMember[]>(
    `/businesses/${businessId}/members`
  );
  return data;
}

/**
 * Adds an existing registered user to the business with a role and status.
 */
export async function addMember(
  businessId: string,
  payload: AddMemberPayload
): Promise<BusinessMember> {
  const { data } = await api.post<BusinessMember>(
    `/businesses/${businessId}/members`,
    payload
  );
  return data;
}

/**
 * Updates a member's role or status (enforcing backend owner/manager rules).
 */
export async function updateMember(
  businessId: string,
  memberId: string,
  payload: UpdateMemberPayload
): Promise<BusinessMember> {
  const { data } = await api.patch<BusinessMember>(
    `/businesses/${businessId}/members/${memberId}`,
    payload
  );
  return data;
}

/**
 * Lists `STAFF`-role members along with their assigned services and schedules.
 */
export async function listStaff(
  businessId: string,
  params: ListStaffParams = {}
): Promise<PaginatedStaff> {
  const { data } = await api.get<PaginatedStaff>(
    `/businesses/${businessId}/staff`,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.status ? { status: params.status } : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    }
  );
  return data;
}

/**
 * Updates a staff member's status (`ACTIVE` / `INVITED` / `SUSPENDED`).
 */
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
 * Replaces the full list of services assigned to a staff member.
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
 * Replaces a staff member's individual weekly working schedule.
 */
export async function updateStaffSchedule(
  businessId: string,
  staffId: string,
  schedule: StaffScheduleEntry[]
): Promise<StaffMember> {
  const { data } = await api.put<StaffMember>(
    `/businesses/${businessId}/staff/${staffId}/schedule`,
    { schedule }
  );
  return data;
}

import type { BusinessRole, PaginationMeta } from "@/types/business";
import type { ServiceStatus } from "@/types/service";

/**
 * TypeScript types for Business Memberships & Staff Management.
 * Mirrors `businesses.service.ts` (`listMembers`) and `staff.service.ts`.
 */
export type MembershipStatus = "INVITED" | "ACTIVE" | "SUSPENDED";

export interface MemberUserInfo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status?: string;
}

export interface BusinessMember {
  id: string;
  userId: string;
  businessId: string;
  role: BusinessRole;
  status: MembershipStatus;
  createdAt: string;
  user: MemberUserInfo;
}

export interface StaffWorkingHour {
  id: string;
  staffId: string;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime: string | null; // "09:00" or null when off
  endTime: string | null; // "17:00" or null when off
  isOff: boolean;
}

export interface StaffServiceAssignment {
  staffId: string;
  serviceId: string;
  service: {
    id: string;
    name: string;
    durationMinutes: number;
    price: string | number;
    status: ServiceStatus;
  };
}

export interface StaffMember extends BusinessMember {
  staffServices: StaffServiceAssignment[];
  workingHours: StaffWorkingHour[];
}

export interface PaginatedStaff {
  data: StaffMember[];
  pagination: PaginationMeta;
}

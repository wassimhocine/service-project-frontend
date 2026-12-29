import type { BusinessRole, PaginationMeta } from "@/types/business";
import type { ServiceStatus } from "@/types/service";

export type MembershipStatus = "INVITED" | "ACTIVE" | "SUSPENDED";

export interface StaffWorkingHour {
  id?: string;
  staffId?: string;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime: string | null; // "09:00" or null when off
  endTime: string | null; // "17:00" or null when off
  isOff: boolean;
}

/**
 * Staff membership returned by `GET /api/v1/businesses/:id/staff`.
 * Includes assigned services and individual weekly working hours.
 */
export interface StaffMember {
  id: string;
  userId: string;
  businessId: string;
  role: "STAFF";
  status: MembershipStatus;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    status: string;
  };
  staffServices: {
    staffId: string;
    serviceId: string;
    service: {
      id: string;
      name: string;
      durationMinutes: number;
      price: string | number;
      status: ServiceStatus;
    };
  }[];
  workingHours: StaffWorkingHour[];
}

export interface PaginatedStaff {
  data: StaffMember[];
  pagination: PaginationMeta;
}

/**
 * Any business member (OWNER, MANAGER, or STAFF) returned by
 * `GET /api/v1/businesses/:id/members`.
 */
export interface BusinessMember {
  id: string;
  userId: string;
  businessId: string;
  role: BusinessRole;
  status: MembershipStatus;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
  };
}

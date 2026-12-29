/**
 * TypeScript types for Authentication.
 *
 * These mirror the exact JSON shapes returned by the backend's
 * `auth.service.ts` (`publicUserSelect`, `login`, `register`).
 */

export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: UserStatus;
  createdAt: string; // ISO date string from JSON serialization
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

/**
 * Standard error payload returned by the Express global error handler:
 * `{ error: { code: "...", message: "..." } }` (or a flat `{ message: "..." }`).
 */
export interface ApiErrorResponse {
  message?: string;
  error?: string | { code?: string; message?: string };
  code?: string;
}

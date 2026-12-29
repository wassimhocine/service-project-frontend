import { api } from "@/lib/api";
import type { AuthResponse, User } from "@/types/auth";

/**
 * Payload types for auth requests.
 * Kept in sync with `src/modules/auth/auth.schemas.ts` on the backend.
 */
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
}

/**
 * Auth API layer.
 *
 * Keeping raw Axios calls in a dedicated `*.api.ts` file separates
 * "how we talk to the server" from "how components render UI".
 */
export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", payload);
  return data;
}

export async function registerRequest(
  payload: RegisterPayload
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/register", payload);
  return data;
}

export async function getMeRequest(): Promise<User> {
  const { data } = await api.get<User>("/auth/me");
  return data;
}

export async function updateMeRequest(
  payload: UpdateProfilePayload
): Promise<User> {
  const { data } = await api.patch<User>("/auth/me", payload);
  return data;
}

export async function logoutRequest(): Promise<void> {
  await api.post("/auth/logout");
}

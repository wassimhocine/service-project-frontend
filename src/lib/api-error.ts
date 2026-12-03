import axios from "axios";
import type { ApiErrorResponse } from "@/types/auth";

/**
 * Extracts a clean, user-friendly error message from any thrown error.
 *
 * Why a helper?
 * Axios wraps HTTP errors inside `error.response.data`, whereas network errors
 * (e.g. backend is offline) only have `error.message`. Centralizing this keeps
 * every form and mutation handler clean and consistent.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const serverMessage =
      error.response?.data?.message || error.response?.data?.error;
    if (serverMessage) return serverMessage;

    if (!error.response) {
      return "Cannot reach the server. Make sure the backend is running on port 3000.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

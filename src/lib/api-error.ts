import axios from "axios";
import type { ApiErrorResponse } from "@/types/auth";

/**
 * Extracts a clean, user-friendly error string from any thrown error.
 *
 * Your Express backend formats errors as `{ error: { code, message } }`.
 * Checking both nested (`data.error.message`) and flat (`data.message`) shapes
 * guarantees we always return a `string` (never an object that would crash React).
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;

    if (data) {
      // Nested shape: `{ error: { code, message } }`
      if (typeof data.error === "object" && data.error !== null) {
        if (typeof data.error.message === "string" && data.error.message) {
          return data.error.message;
        }
      }
      // Flat string shapes: `{ message: "..." }` or `{ error: "..." }`
      if (typeof data.message === "string" && data.message) {
        return data.message;
      }
      if (typeof data.error === "string" && data.error) {
        return data.error;
      }
    }

    if (!error.response) {
      return "Cannot reach the server. Make sure the backend is running on port 3000.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

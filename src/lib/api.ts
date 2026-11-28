import axios from "axios";

/**
 * Storage key used to persist the JWT access token in the browser.
 * Keeping it in a constant prevents typos across auth helpers.
 */
export const AUTH_TOKEN_KEY = "serviceflow_access_token";

/**
 * Centralized Axios instance for all calls to the ServiceFlow backend.
 *
 * Why a shared instance instead of calling `axios.get(...)` directly?
 * 1. `baseURL` is configured once from `NEXT_PUBLIC_API_URL`, so endpoints stay
 *    short (e.g. `api.get("/auth/me")`).
 * 2. Interceptors automatically attach the JWT token to every request and
 *    normalize error handling in one place.
 */
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15_000, // Fail fast after 15 seconds if the backend is unreachable
});

/**
 * Request Interceptor: runs right before every outgoing HTTP request.
 *
 * In Next.js, code can run on the server (SSR) where `window` and `localStorage`
 * do not exist. Checking `typeof window !== "undefined"` ensures we only touch
 * `localStorage` in the browser.
 */
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

/**
 * Response Interceptor: runs whenever the backend responds (success or error).
 *
 * If the backend returns 401 Unauthorized (e.g., expired or invalid JWT),
 * we clear the stale token so the UI can cleanly redirect to `/login`.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error.response?.status === 401) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return Promise.reject(error);
  }
);

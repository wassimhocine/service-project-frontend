"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AUTH_TOKEN_KEY } from "@/lib/api";
import {
  getMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
  updateMeRequest,
  type LoginPayload,
  type RegisterPayload,
  type UpdateProfilePayload,
} from "@/features/auth/auth.api";
import type { User } from "@/types/auth";

interface AuthContextValue {
  /** The currently signed-in user, or `null` if signed out. */
  user: User | null;
  /** `true` while checking localStorage / calling `/auth/me` on initial load. */
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Global authentication state provider.
 *
 * How the session lifecycle works:
 * 1. On first mount, check `localStorage` for a saved JWT.
 * 2. If found, call `GET /auth/me` to verify it's still valid and load the user.
 * 3. On `login()` / `register()`, save the returned JWT and update `user`.
 * 4. On `logout()`, notify the backend, clear the JWT, and wipe TanStack Query's
 *    cache so no private data from the previous user lingers in memory.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session when the app loads in the browser
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const me = await getMeRequest();
        if (active) setUser(me);
      } catch {
        // Token was expired or invalid — Axios interceptor already cleared it
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const { user: loggedInUser, token } = await loginRequest(payload);
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { user: newUser, token } = await registerRequest(payload);
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(newUser);
    return newUser;
  }, []);

  /**
   * Calls `PATCH /auth/me` and immediately updates the `user` in Context
   * so components like `Navbar` show the new name without a page refresh.
   */
  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const updatedUser = await updateMeRequest(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Even if the network call fails, still clear local session state
    } finally {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, updateProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Custom hook to access auth state from any Client Component.
 * Throws a helpful error if someone forgets to wrap the tree in `<AuthProvider>`.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an <AuthProvider>");
  }
  return ctx;
}

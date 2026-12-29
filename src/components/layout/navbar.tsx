"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";

/**
 * Top navigation bar shared across public and auth pages.
 *
 * Reads live auth state from `useAuth()` so it automatically switches between
 * "Log in / Sign up" and the signed-in user's name + "Log out".
 */
export function Navbar() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    toast.success("Logged out");
    router.push("/login");
  }

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          ServiceFlow
        </Link>

        <nav className="flex items-center gap-3">
          {isLoading ? (
            // Subtle placeholder while `/auth/me` is resolving
            <div className="h-9 w-24 animate-pulse rounded-md bg-muted" />
          ) : user ? (
            <>
              <Link
                href="/businesses"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                My Businesses
              </Link>
              <Link
                href="/my-appointments"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                My Appointments
              </Link>
              <Link
                href="/profile"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Hi, {user.firstName}
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Log in
              </Link>
              <Link href="/register" className={buttonVariants({ size: "sm" })}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

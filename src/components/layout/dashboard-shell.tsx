"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  CalendarDays,
  Clock,
  ExternalLink,
  LayoutDashboard,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { listMyBusinesses } from "@/features/businesses/businesses.api";
import { useBusiness } from "@/providers/business-provider";
import type { BusinessRole } from "@/types/business";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  /** Roles allowed to see this navigation link. */
  roles: BusinessRole[];
}

/**
 * Shared dashboard layout shell for `/businesses/[businessId]/*`.
 *
 * Includes:
 * - A simple `<select>` Business Switcher so users belonging to multiple
 *   businesses can jump between workspaces in one click.
 * - Role-filtered sidebar navigation links.
 * - A direct link to preview the business's public storefront (`/b/[slug]`).
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const business = useBusiness();
  const pathname = usePathname();
  const router = useRouter();

  const { data: myBusinesses = [] } = useQuery({
    queryKey: ["my-businesses"],
    queryFn: listMyBusinesses,
  });

  const base = `/businesses/${business.id}`;

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: base,
      icon: LayoutDashboard,
      roles: ["OWNER", "MANAGER", "STAFF"],
    },
    {
      label: "Appointments",
      href: `${base}/appointments`,
      icon: CalendarDays,
      roles: ["OWNER", "MANAGER", "STAFF"],
    },
    {
      label: "Services",
      href: `${base}/services`,
      icon: Briefcase,
      roles: ["OWNER", "MANAGER"],
    },
    {
      label: "Staff & Members",
      href: `${base}/staff`,
      icon: UserCheck,
      roles: ["OWNER", "MANAGER"],
    },
    {
      label: "Schedule",
      href: `${base}/schedule`,
      icon: Clock,
      roles: ["OWNER", "MANAGER"],
    },
    {
      label: "Customers",
      href: `${base}/customers`,
      icon: Users,
      roles: ["OWNER", "MANAGER", "STAFF"],
    },
    {
      label: "Settings",
      href: `${base}/settings`,
      icon: Settings,
      roles: ["OWNER"],
    },
  ];

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(business.myRole)
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 space-y-4 md:w-60">
        {/* Business Switcher */}
        <div className="rounded-xl border bg-card p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Workspace
            </span>
            <Badge variant="secondary" className="text-[11px]">
              {business.myRole}
            </Badge>
          </div>

          <select
            aria-label="Switch business workspace"
            value={business.id}
            onChange={(e) => router.push(`/businesses/${e.target.value}`)}
            className="w-full rounded-md border bg-background px-2.5 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {myBusinesses.length > 0 ? (
              myBusinesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))
            ) : (
              <option value={business.id}>{business.name}</option>
            )}
          </select>

          <Link
            href={`/b/${business.slug}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View public storefront
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-row gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Active Dashboard Page Content */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

"use client";

import { Building2, LayoutDashboard, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/dashboard/properties", label: "Properties", Icon: Building2 },
  { href: "/dashboard/tenants", label: "Tenants", Icon: UsersRound },
] as const;

type DashboardNavigationProps = {
  variant: "desktop" | "mobile";
};

function isActivePath(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function linkClassName(active: boolean, mobile: boolean) {
  if (mobile) {
    return `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium transition-colors ${
      active
        ? "bg-emerald-50 text-emerald-800"
        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
    }`;
  }

  return `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    active
      ? "bg-emerald-50 text-emerald-900"
      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
  }`;
}

export function DashboardNavigation({
  variant,
}: DashboardNavigationProps) {
  const pathname = usePathname();
  const mobile = variant === "mobile";

  const content = links.map(({ href, label, Icon }) => {
    const active = isActivePath(pathname, href);

    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={linkClassName(active, mobile)}
      >
        {mobile && <Icon aria-hidden="true" className="size-5" />}
        {label}
      </Link>
    );
  });

  if (mobile) {
    return (
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-1 px-2 pt-1">
          {content}
        </div>
      </nav>
    );
  }

  return <div className="hidden items-center gap-1 sm:flex">{content}</div>;
}

export function DashboardNavigationFallback({
  variant,
}: DashboardNavigationProps) {
  const mobile = variant === "mobile";
  const content = links.map(({ href, label, Icon }) => (
    <Link
      key={href}
      href={href}
      className={linkClassName(false, mobile)}
    >
      {mobile && <Icon aria-hidden="true" className="size-5" />}
      {label}
    </Link>
  ));

  if (mobile) {
    return (
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-1 px-2 pt-1">
          {content}
        </div>
      </nav>
    );
  }

  return <div className="hidden items-center gap-1 sm:flex">{content}</div>;
}

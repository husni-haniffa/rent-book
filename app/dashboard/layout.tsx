import { UserButton } from "@clerk/nextjs";
import { Building2, LayoutDashboard, UsersRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="min-h-screen bg-[#f8faf8] pb-20 text-slate-950 sm:pb-0">
      <header className="border-b border-slate-200/80 bg-white">
        <nav
          aria-label="Dashboard navigation"
          className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link href="/" className="text-xl font-semibold tracking-tight">
            RentBook
          </Link>
          <div className="hidden items-center gap-1 sm:flex">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/properties"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              Properties
            </Link>
            <Link
              href="/dashboard/tenants"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              Tenants
            </Link>
          </div>
          <Suspense
            fallback={
              <span
                aria-label="Loading account menu"
                className="size-9 rounded-full bg-slate-100"
              />
            }
          >
            <UserButton />
          </Suspense>
        </nav>
      </header>
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-3">
          <Link
            href="/dashboard"
            className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-slate-700"
          >
            <LayoutDashboard aria-hidden="true" className="size-5" />
            Dashboard
          </Link>
          <Link
            href="/dashboard/properties"
            className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-slate-700"
          >
            <Building2 aria-hidden="true" className="size-5" />
            Properties
          </Link>
          <Link
            href="/dashboard/tenants"
            className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-slate-700"
          >
            <UsersRound aria-hidden="true" className="size-5" />
            Tenants
          </Link>
        </div>
      </nav>
      {children}
    </div>
  );
}

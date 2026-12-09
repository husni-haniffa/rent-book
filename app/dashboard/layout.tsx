import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="min-h-screen bg-[#f8faf8] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <nav
          aria-label="Dashboard navigation"
          className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-semibold tracking-tight">
              RentBook
            </Link>
            <div className="hidden items-center gap-1 sm:flex">
              <Link
                href="/dashboard"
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
      {children}
    </div>
  );
}

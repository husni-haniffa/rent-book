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
          className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 px-4 py-3 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0 lg:px-8"
        >
          <Link href="/" className="text-xl font-semibold tracking-tight">
            RentBook
          </Link>
          <div className="order-last mt-2 flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:mt-0 sm:w-auto">
            <Link
              href="/dashboard"
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/properties"
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              Properties
            </Link>
            <Link
              href="/dashboard/tenants"
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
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
      {children}
    </div>
  );
}

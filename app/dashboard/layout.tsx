import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import {
  DashboardNavigation,
  DashboardNavigationFallback,
} from "@/components/dashboard/dashboard-navigation";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="min-h-screen bg-[#f8faf8] pb-[calc(4rem_+_env(safe-area-inset-bottom))] text-slate-950 sm:pb-0">
      <header className="border-b border-slate-200/80 bg-white">
        <nav
          aria-label="Dashboard navigation"
          className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link href="/" className="text-xl font-semibold tracking-tight">
            RentBook
          </Link>
          <Suspense
            fallback={<DashboardNavigationFallback variant="desktop" />}
          >
            <DashboardNavigation variant="desktop" />
          </Suspense>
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
      <Suspense
        fallback={<DashboardNavigationFallback variant="mobile" />}
      >
        <DashboardNavigation variant="mobile" />
      </Suspense>
      {children}
    </div>
  );
}

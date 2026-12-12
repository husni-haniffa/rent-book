import { auth } from "@clerk/nextjs/server";
import { DashboardOverviewPage } from "@/components/dashboard/dashboard-overview";

export default async function DashboardPage() {
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <DashboardOverviewPage />
    </main>
  );
}

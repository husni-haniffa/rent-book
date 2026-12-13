import { auth } from "@clerk/nextjs/server";
import { TenantsManager } from "@/components/dashboard/tenants-manager";

export default async function TenantsPage() {
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <TenantsManager />
    </main>
  );
}

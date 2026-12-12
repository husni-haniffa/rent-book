import { auth } from "@clerk/nextjs/server";
import { TenantsManager } from "@/components/dashboard/tenants-manager";

export default async function TenantsPage() {
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <TenantsManager />
    </main>
  );
}

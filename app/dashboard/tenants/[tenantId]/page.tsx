import { auth } from "@clerk/nextjs/server";
import { TenantRentManager } from "@/components/dashboard/tenant-rent-manager";

type TenantRentPageProps = {
  params: Promise<{ tenantId: string }>;
};

export default async function TenantRentPage({
  params,
}: TenantRentPageProps) {
  await auth.protect();
  const { tenantId } = await params;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <TenantRentManager tenantId={tenantId} />
    </main>
  );
}

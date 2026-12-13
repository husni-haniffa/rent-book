import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { TenantRentManager } from "@/components/dashboard/tenant-rent-manager";

type TenantRentPageProps = {
  params: Promise<{ tenantId: string }>;
};

export default async function TenantRentPage({ params }: TenantRentPageProps) {
  await auth.protect();

  return (
    <Suspense fallback={<TenantRentFallback />}>
      <TenantRentContent params={params} />
    </Suspense>
  );
}

async function TenantRentContent({ params }: TenantRentPageProps) {
  const { tenantId } = await params;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <TenantRentManager tenantId={tenantId} />
    </main>
  );
}

function TenantRentFallback() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <p className="text-sm font-semibold tracking-wide text-emerald-700">
        Rent history
      </p>
      <div
        className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600"
        role="status"
      >
        Loading tenant rent history...
      </div>
    </main>
  );
}

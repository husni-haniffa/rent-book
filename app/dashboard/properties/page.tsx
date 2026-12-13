import { auth } from "@clerk/nextjs/server";
import { PropertiesManager } from "@/components/dashboard/properties-manager";

export default async function PropertiesPage() {
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <PropertiesManager />
    </main>
  );
}

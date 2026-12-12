import { auth } from "@clerk/nextjs/server";
import { PropertiesManager } from "@/components/dashboard/properties-manager";

export default async function PropertiesPage() {
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PropertiesManager />
    </main>
  );
}

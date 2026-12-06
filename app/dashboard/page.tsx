import { auth } from "@clerk/nextjs/server";

export default async function DashboardPage() {
  await auth.protect();

  return (
    <main className="min-h-screen bg-[#f8faf8] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-7xl">
        <p className="text-sm font-semibold tracking-wide text-emerald-700">
          RentBook workspace
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Dashboard
        </h1>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Welcome to RentBook</h2>
          <p className="mt-2 max-w-2xl leading-7 text-slate-600">
            Your workspace is ready. Your properties and rent records will be
            organized here.
          </p>
        </div>
      </section>
    </main>
  );
}

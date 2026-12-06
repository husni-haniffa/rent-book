"use client"
import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  const { isLoaded, isSignedIn } = useUser();

  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white/80">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link href="/" className="text-xl font-semibold tracking-tight">
            RentBook
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            {isLoaded &&
              (isSignedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className={buttonVariants({
                      variant: "ghost",
                      size: "lg",
                      className: "h-10 px-3 text-slate-700 sm:px-4",
                    })}
                  >
                    Dashboard
                  </Link>
                  <UserButton />
                </>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    className={buttonVariants({
                      variant: "ghost",
                      size: "lg",
                      className: "h-10 px-3 text-slate-700 sm:px-4",
                    })}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/sign-up"
                    className={buttonVariants({
                      size: "lg",
                      className:
                        "h-10 bg-emerald-700 px-3 text-white hover:bg-emerald-800 sm:px-4",
                    })}
                  >
                    Sign up
                  </Link>
                </>
              ))}
          </div>
        </nav>
      </header>

      <main className="flex flex-1 items-center px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <section className="mx-auto max-w-4xl text-center">
          <p className="mb-5 text-sm font-semibold tracking-wide text-emerald-700">
            A simpler way to manage your rentals
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl md:text-6xl">
            Your properties, rent, and records — all in one place.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Keep your properties organized, manage the details, and track rent
            digitally with RentBook.
          </p>
        </section>
      </main>
    </div>
  );
}

import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense fallback={<p role="status">Loading sign-up form...</p>}>
        <SignUp forceRedirectUrl="/dashboard" />
      </Suspense>
    </div>
  );
}

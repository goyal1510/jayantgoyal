import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@jayantgoyal/web-ui/auth-presentation";
import { AuthWelcomeShell } from "@/components/auth/auth-welcome-shell";
import { Button } from "@jayantgoyal/web-ui/button";

export const metadata: Metadata = { title: "Verify Email" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return (
    <AuthWelcomeShell>
      <AuthCard bare>
        <div className="space-y-4 text-center">
          <h1 className="text-2xl font-bold">
            {status === "confirmed" ? "Email Verified" : "Check Your Email"}
          </h1>
          {status !== "confirmed" && (
            <p className="text-muted-foreground text-sm">
              Open the verification link sent to your email address.
            </p>
          )}
          <Button asChild className="w-full">
            <Link href="/welcome">Continue to sign in</Link>
          </Button>
        </div>
      </AuthCard>
    </AuthWelcomeShell>
  );
}

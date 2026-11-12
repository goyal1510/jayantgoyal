import type { Metadata } from "next";

import { MfaManager } from "@/components/account/mfa-manager";
import { PasswordForm } from "@/components/account/password-form";
import { SecuritySection } from "@/components/account/security-section";
import { SignInMethods } from "@/components/account/sign-in-methods";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";

export const metadata: Metadata = { title: "Account Security" };
export const dynamic = "force-dynamic";

export default async function AccountSecurityPage() {
  const supabase = await createSupabaseServerClient();
  const [userResult, factorsResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.mfa.listFactors(),
  ]);
  const identities = userResult.data.user?.identities ?? [];
  const factorId =
    factorsResult.data?.totp.find((factor) => factor.status === "verified")
      ?.id ?? null;
  const connected = new Set(
    identities
      .map(({ provider }) => provider)
      .filter((provider) => provider === "google" || provider === "github"),
  ).size;

  return (
    <div className="space-y-4">
      <CompactPageHeader title="Account Security" />
      <div className="divide-y rounded-xl border bg-card">
        <SecuritySection
          section="password"
          title="Password"
          action="Change"
        >
          <PasswordForm />
        </SecuritySection>
        {factorsResult.error ? (
          <SecuritySection
            section="mfa"
            title="Two-Factor Authentication"
            status="Unavailable"
            action="Details"
          >
            <p className="text-sm text-muted-foreground">
              Authenticator status is unavailable. Reload the page to try again.
            </p>
          </SecuritySection>
        ) : (
          <MfaManager initialFactorId={factorId} />
        )}
        <SecuritySection
          section="providers"
          title="Sign-In Methods"
          status={
            userResult.error
              ? "Unavailable"
              : connected
                ? `${connected} connected`
                : "None connected"
          }
          action="Manage"
        >
          {userResult.error ? (
            <p className="text-sm text-muted-foreground">
              Reload the page to try again.
            </p>
          ) : (
            <SignInMethods identities={identities} />
          )}
        </SecuritySection>
      </div>
    </div>
  );
}

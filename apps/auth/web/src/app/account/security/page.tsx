import type { Metadata } from "next";

import { MfaManager } from "@/components/account/mfa-manager";
import { PasswordForm } from "@/components/account/password-form";
import { SecuritySection } from "@/components/account/security-section";
import { SignInMethods } from "@/components/account/sign-in-methods";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";

export const metadata: Metadata = { title: "Account security" };
export const dynamic = "force-dynamic";

export default async function AccountSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const [{ section }, supabase] = await Promise.all([
    searchParams,
    createSupabaseServerClient(),
  ]);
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
      <CompactPageHeader title="Account security" />
      <div
        key={typeof section === "string" ? section : undefined}
        className="divide-y rounded-xl border bg-card"
      >
        <SecuritySection
          title="Password"
          description="Confirm your current password to choose a new one."
          action="Change"
          initiallyOpen={section === "password"}
        >
          <div className="max-w-md">
            <PasswordForm />
          </div>
        </SecuritySection>
        {factorsResult.error ? (
          <SecuritySection
            title="Two-factor authentication"
            description="Authenticator status is temporarily unavailable."
            action="Details"
            initiallyOpen={section === "mfa"}
          >
            <p className="text-sm text-muted-foreground">
              Reload the page to try again.
            </p>
          </SecuritySection>
        ) : (
          <MfaManager
            initialFactorId={factorId}
            initiallyOpen={section === "mfa"}
          />
        )}
        <SecuritySection
          title="Sign-in methods"
          description="Manage your connected Google and GitHub accounts."
          status={
            userResult.error
              ? "Unavailable"
              : connected
                ? `${connected} connected`
                : "None connected"
          }
          action="Manage"
          initiallyOpen={section === "providers"}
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

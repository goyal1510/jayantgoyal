import Link from "next/link";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { Button } from "@jayantgoyal/web-ui/button";

export function RecoveryReadiness({
  emailVerified,
  authenticatorEnabled,
  providers,
  identityCount,
}: {
  emailVerified: boolean;
  authenticatorEnabled: boolean;
  providers: readonly string[];
  identityCount: number;
}) {
  const checks = [
    {
      title: "Account Email",
      status: emailVerified ? "Verified" : "Needs verification",
      ready: emailVerified,
    },
    {
      title: "Authenticator",
      status: authenticatorEnabled ? "Enabled" : "Not set up",
      ready: authenticatorEnabled,
      href: "/account/security?section=mfa",
      action: "Two-factor settings",
    },
    {
      title: "Connected Sign-In",
      status: providers.length ? providers.join(", ") : "None connected",
      ready: providers.length > 0,
      href: "/account/security?section=providers",
      action: "Sign-in settings",
    },
  ];

  return (
    <div className="space-y-3">
      <ul className="divide-y rounded-lg border px-3">
        {checks.map((check) => (
          <li className="space-y-2.5 py-3 text-sm" key={check.title}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{check.title}</p>
              <Badge variant={check.ready ? "success" : "warning"}>
                {check.status}
              </Badge>
            </div>
            {check.href && (
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href={check.href}>{check.action}</Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
      {identityCount === 1 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
          Add a second sign-in method before disconnecting your current one.
        </p>
      )}
    </div>
  );
}

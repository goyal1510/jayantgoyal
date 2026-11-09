import Link from "next/link";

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
      title: "Account email",
      status: emailVerified ? "Email verified" : "Email verification needed",
    },
    {
      title: "Authenticator",
      status: authenticatorEnabled
        ? "Required during password recovery"
        : "No verified authenticator",
      href: "/account/security?section=mfa",
      action: "Two-factor settings",
    },
    {
      title: "Connected sign-in",
      status: providers.length
        ? providers.join(", ")
        : "No connected providers",
      href: "/account/security?section=providers",
      action: "Sign-in settings",
    },
  ];

  return (
    <div className="space-y-3">
      <ul className="divide-y rounded-lg border px-3">
        {checks.map((check) => (
          <li className="space-y-1 py-3 text-sm" key={check.title}>
            <p className="font-medium">{check.title}</p>
            <p className="text-muted-foreground">{check.status}</p>
            {check.href && (
              <Link className="underline underline-offset-4" href={check.href}>
                {check.action}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {identityCount < 2 && (
        <p className="text-sm text-muted-foreground">
          Add another sign-in method before disconnecting your only linked
          identity.
        </p>
      )}
    </div>
  );
}

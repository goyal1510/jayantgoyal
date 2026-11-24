import { readAdminShell } from "@/lib/shell-data";

export default async function PortfolioAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await readAdminShell();
  const mutationAccess = { allowed: profile?.canUpdate === true };

  return (
    <div className="space-y-4">
      <fieldset
        disabled={!mutationAccess.allowed}
        className="min-w-0 border-0 p-0 disabled:opacity-90"
      >
        {children}
      </fieldset>
    </div>
  );
}

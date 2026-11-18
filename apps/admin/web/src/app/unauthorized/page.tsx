"use client";

import { applicationUrl } from "@jayantgoyal/web-urls";

import { ShieldX, ArrowLeft } from "lucide-react";
import { buildAuthLogoutUrl } from "@jayantgoyal/web-auth/entry";
import { Button } from "@jayantgoyal/web-ui/button";
import { Card, CardContent, CardHeader } from "@jayantgoyal/web-ui/card";

export default function UnauthorizedPage() {
  function handleLogout() {
    window.location.href = buildAuthLogoutUrl({
      requestUrl: window.location.href,
    }).toString();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-1">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive">
            <ShieldX className="h-6 w-6 text-destructive-foreground" />
          </div>
          <h1 className="text-2xl font-semibold">Access Denied</h1>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Contact your super administrator to request access.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild>
              <a
                href={applicationUrl(
                  "studio",
                  "/",
                  process.env.NEXT_PUBLIC_STUDIO_URL,
                )}
              >
                Back to Studio
              </a>
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

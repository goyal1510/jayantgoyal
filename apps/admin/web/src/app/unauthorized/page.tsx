"use client";

import { AppsLauncher } from "@jayantgoyal/web-ui/apps-launcher";

import { ShieldX, ArrowLeft } from "lucide-react";
import { buildAuthLogoutUrl } from "@jayantgoyal/web-auth/entry";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";

export default function UnauthorizedPage() {
  function handleLogout() {
    window.location.href = buildAuthLogoutUrl({
      requestUrl: window.location.href,
    }).toString();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="absolute right-4 top-4">
        <AppsLauncher currentApp="admin" />
      </div>
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-1">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive">
            <ShieldX className="h-6 w-6 text-destructive-foreground" />
          </div>
          <CardTitle className="text-2xl">Access Denied</CardTitle>
          <CardDescription>
            You do not have permission to access the admin panel.
            <br />
            Only administrators can access this area.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            If you believe this is an error, please contact the super
            administrator to request access.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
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

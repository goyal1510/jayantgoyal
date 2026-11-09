import type { User } from "@supabase/supabase-js";

import {
  linkGithubAction,
  linkGoogleAction,
  unlinkIdentityAction,
} from "@/app/actions/account";
import { GithubIcon, GoogleIcon } from "@jayantgoyal/web-ui/auth-presentation";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";

export function SignInMethods({
  identities,
}: {
  identities: NonNullable<User["identities"]>;
}) {
  const google = identities.find((identity) => identity.provider === "google");
  const github = identities.find((identity) => identity.provider === "github");

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GoogleIcon className="size-5" /> Google
          </CardTitle>
          <CardDescription>
            {google ? "Connected" : "Not connected"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {google ? (
            <form action={unlinkIdentityAction}>
              <input type="hidden" name="identity_id" value={google.id} />
              <Button
                type="submit"
                variant="destructive"
                className="w-full"
                disabled={identities.length < 2}
              >
                Disconnect Google
              </Button>
              {identities.length < 2 && (
                <p className="text-muted-foreground mt-2 text-xs">
                  Add another sign-in method before disconnecting the last
                  identity.
                </p>
              )}
            </form>
          ) : (
            <form action={linkGoogleAction}>
              <Button type="submit" className="w-full">
                Connect Google
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GithubIcon className="size-5" /> GitHub
          </CardTitle>
          <CardDescription>
            {github ? "Connected" : "Not connected"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {github ? (
            <form action={unlinkIdentityAction}>
              <input type="hidden" name="identity_id" value={github.id} />
              <Button
                type="submit"
                variant="destructive"
                className="w-full"
                disabled={identities.length < 2}
              >
                Disconnect GitHub
              </Button>
              {identities.length < 2 && (
                <p className="text-muted-foreground mt-2 text-xs">
                  Add another sign-in method before disconnecting the last
                  identity.
                </p>
              )}
            </form>
          ) : (
            <form action={linkGithubAction}>
              <Button type="submit" className="w-full">
                Connect GitHub
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

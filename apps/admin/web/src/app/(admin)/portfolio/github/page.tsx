import type { Metadata } from "next";
import { ExternalLink, Github, Radio } from "lucide-react";
import { Badge } from "@jayantgoyal/web-ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";

import { SectionEditorialPanel } from "@/components/portfolio/section-editorial-panel";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadGithubActivityWorkspace } from "@/lib/portfolio-workspace";
import { ActivitySourceForm } from "../activity/activity-source-form";

export const metadata: Metadata = { title: "GitHub" };

export default async function GithubActivityWorkspacePage() {
  const supabase = await createSupabaseServerClient();
  const { hero: heroRecord, editorial } =
    await loadGithubActivityWorkspace(supabase);
  const githubUsername = heroRecord?.github_username ?? "";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <CompactPageHeader title="GitHub" />
      <SectionEditorialPanel sectionKey="github_activity" {...editorial} />
      <ActivitySourceForm initialData={heroRecord} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-muted/30">
          <CardHeader>
            <Badge variant="outline">
              <Radio className="text-emerald-500" aria-hidden="true" />
              Live source
            </Badge>
            <CardTitle className="text-base">GitHub Profile</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            The public Portfolio reads the configured GitHub username from the
            canonical Hero record and requests activity through its own API.
            {githubUsername ? (
              <a
                href={`https://github.com/${githubUsername}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4"
              >
                @{githubUsername}
                <ExternalLink className="size-3.5" />
              </a>
            ) : null}
          </CardContent>
        </Card>
        <Card className="bg-muted/30">
          <CardHeader>
            <Github className="size-5 text-muted-foreground" />
            <CardTitle className="text-base">What Is Editable</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Edit the heading copy here. Keep GitHub metrics derived so the
            public surface stays trustworthy.
          </CardContent>
        </Card>
        <Card className="bg-muted/30">
          <CardHeader>
            <ExternalLink className="size-5 text-muted-foreground" />
            <CardTitle className="text-base">Open Source</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Verify the latest contribution history directly on the linked GitHub
            profile before publishing a content change.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

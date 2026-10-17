"use client";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { copyToolText } from "@/lib/tools/clipboard";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Copy } from "lucide-react";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function SlugifyStringClient() {
  const [input, setInput] = React.useState("");
  const [slug, setSlug] = React.useState("");

  React.useEffect(() => {
    if (!input.trim()) {
      setSlug("");
      return;
    }
    setSlug(slugify(input));
  }, [input]);

  const copyToClipboard = () => {
    void copyToolText(slug, "Slug copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Input Text</CardTitle>
            <CardDescription>Enter text to slugify</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter text..."
              className="w-full min-h-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Slug</CardTitle>
                <CardDescription>URL-safe slug</CardDescription>
              </div>
              {slug && (
                <Button variant="outline" size="icon" onClick={copyToClipboard}>
                  <Copy className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <Input value={slug} readOnly className="font-mono" />
            <p className="text-sm text-muted-foreground mt-2">
              Safe for use in URLs, filenames, and IDs
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

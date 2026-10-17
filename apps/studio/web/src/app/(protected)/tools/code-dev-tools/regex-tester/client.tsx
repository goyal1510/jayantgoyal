"use client";
import { Textarea } from "@jayantgoyal/web-ui/textarea";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";

export default function RegexTesterClient() {
  const [pattern, setPattern] = React.useState("");
  const [testText, setTestText] = React.useState("");
  const [flags, setFlags] = React.useState("g");
  const [matches, setMatches] = React.useState<string[]>([]);
  const [truncated, setTruncated] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    setMatches([]);
    setError("");
    setTruncated(false);
    if (!testText) return;
    if (pattern.length > 2_000 || testText.length > 100_000) {
      setError(
        "Use a pattern up to 2,000 characters and text up to 100,000 characters.",
      );
      return;
    }
    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../../../../../lib/tools/regex.worker.ts", import.meta.url),
      );
    } catch {
      setError("This browser cannot run the isolated regex worker.");
      return;
    }
    const timer = setTimeout(() => {
      worker.terminate();
      setError("Pattern timed out. Simplify it and try again.");
    }, 1_000);
    worker.onmessage = (
      event: MessageEvent<{
        matches: string[];
        error: string;
        truncated: boolean;
      }>,
    ) => {
      clearTimeout(timer);
      worker.terminate();
      setMatches(event.data.matches);
      setError(event.data.error);
      setTruncated(event.data.truncated);
    };
    worker.onerror = () => {
      clearTimeout(timer);
      worker.terminate();
      setError("Unable to execute this pattern.");
    };
    worker.postMessage({ pattern, text: testText, flags });
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [pattern, testText, flags]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Regex Pattern</CardTitle>
          <CardDescription>Enter regular expression</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pattern">Pattern</Label>
            <Input
              id="pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Pattern without / delimiters"
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="flags">Flags</Label>
            <Input
              id="flags"
              value={flags}
              onChange={(e) => setFlags(e.target.value)}
              placeholder="g, i, m, s, u, y"
            />
            <p className="text-xs text-muted-foreground">
              g=global, i=ignoreCase, m=multiline, s=dotAll, u=unicode, y=sticky
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Test Text</CardTitle>
            <CardDescription>Text to test against</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              aria-label="Test text"
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Enter text to test..."
              className="w-full min-h-[300px] rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Matches</CardTitle>
            <CardDescription>Found matches</CardDescription>
          </CardHeader>
          <CardContent>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : matches.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  {truncated
                    ? "Showing the first 500 matches:"
                    : `Found ${matches.length} match(es):`}
                </p>
                <div className="space-y-1 max-h-[250px] overflow-y-auto">
                  {matches.map((match, index) => (
                    <div
                      key={index}
                      className="p-2 bg-muted rounded text-sm font-mono"
                    >
                      {match}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No matches found</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

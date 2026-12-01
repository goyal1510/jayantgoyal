"use client";

import * as React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";

const mimeTypes: Record<string, string[]> = {
  "application/json": ["json"],
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/gif": ["gif"],
  "image/svg+xml": ["svg"],
  "text/html": ["html", "htm"],
  "text/css": ["css"],
  "text/javascript": ["js"],
  "text/plain": ["txt"],
  "video/mp4": ["mp4"],
  "audio/mpeg": ["mp3"],
};

const extensionToMime: Record<string, string> = {};
Object.entries(mimeTypes).forEach(([mime, exts]) => {
  exts.forEach((ext) => {
    extensionToMime[ext] = mime;
  });
});

export default function MIMETypesClient() {
  const [input, setInput] = React.useState("");
  const [mode, setMode] = React.useState<"mime" | "ext">("mime");
  const [result, setResult] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (!input.trim()) {
      setResult([]);
      return;
    }

    if (mode === "mime") {
      const mime = input.toLowerCase();
      setResult(mimeTypes[mime] || []);
    } else {
      const ext = input.toLowerCase().replace(/^\./, "");
      setResult([extensionToMime[ext] || "Unknown"]);
    }
  }, [input, mode]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Convert</CardTitle>
            <div className="flex min-w-0 flex-wrap gap-2">
              <button
                onClick={() => setMode("mime")}
                className={`cursor-pointer px-3 py-1 rounded text-sm ${mode === "mime" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                MIME - Extensions
              </button>
              <button
                onClick={() => setMode("ext")}
                className={`cursor-pointer px-3 py-1 rounded text-sm ${mode === "ext" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                Extension - MIME
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === "mime" ? "application/json" : ".json"}
            className="font-mono"
          />
        </CardContent>
      </Card>

      {result.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Result</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {result.map((r, i) => (
                <p key={i} className="font-mono">
                  {r}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

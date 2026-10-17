"use client";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { copyToolText } from "@/lib/tools/clipboard";

import * as React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Button } from "@jayantgoyal/web-ui/button";
import { Copy } from "lucide-react";

const htmlEntities: Record<string, string> = {
  "<": "&lt;",
  ">": "&gt;",
  "&": "&amp;",
  '"': "&quot;",
  "'": "&apos;",
};

const entityToChar: Record<string, string> = Object.fromEntries(
  Object.entries(htmlEntities).map(([char, entity]) => [entity, char]),
);

function escapeHTML(text: string): string {
  return text.replace(/[<>&"']/g, (char) => htmlEntities[char] || char);
}

function unescapeHTML(text: string): string {
  return text.replace(/&[a-z]+;/gi, (entity) => entityToChar[entity] || entity);
}

export default function HTMLEntitiesClient() {
  const [mode, setMode] = React.useState<"escape" | "unescape">("escape");
  const [input, setInput] = React.useState("");
  const [output, setOutput] = React.useState("");

  React.useEffect(() => {
    if (!input.trim()) {
      setOutput("");
      return;
    }

    if (mode === "escape") {
      setOutput(escapeHTML(input));
    } else {
      setOutput(unescapeHTML(input));
    }
  }, [input, mode]);

  const copyToClipboard = () => {
    void copyToolText(output, "Copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Mode</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={mode === "escape" ? "default" : "outline"}
                onClick={() => setMode("escape")}
              >
                Escape
              </Button>
              <Button
                variant={mode === "unescape" ? "default" : "outline"}
                onClick={() => setMode("unescape")}
              >
                Unescape
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {mode === "escape" ? "Input" : "Escaped Input"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "escape" ? "Enter text..." : "Enter HTML entities..."
              }
              className="w-full min-h-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {mode === "escape" ? "Escaped Output" : "Unescaped Output"}
              </CardTitle>
              {output && (
                <Button variant="outline" size="icon" onClick={copyToClipboard}>
                  <Copy className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <Textarea
              value={output}
              readOnly
              placeholder="Result will appear here..."
              className="w-full min-h-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

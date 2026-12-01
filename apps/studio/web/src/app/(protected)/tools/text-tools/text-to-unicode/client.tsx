"use client";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { textToUnicode, unicodeToText } from "@/lib/tools/text-encoding";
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
import { Copy } from "lucide-react";

export default function TextToUnicodeClient() {
  const [mode, setMode] = React.useState<"to-unicode" | "from-unicode">(
    "to-unicode",
  );
  const [input, setInput] = React.useState("");
  const [output, setOutput] = React.useState("");

  React.useEffect(() => {
    if (!input.trim()) {
      setOutput("");
      return;
    }

    try {
      if (mode === "to-unicode") {
        setOutput(textToUnicode(input));
      } else {
        setOutput(unicodeToText(input));
      }
    } catch {
      setOutput("Conversion failed");
    }
  }, [input, mode]);

  const copyToClipboard = () => {
    void copyToolText(output, "Copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Mode</CardTitle>
            <div className="flex min-w-0 flex-wrap gap-2">
              <Button
                variant={mode === "to-unicode" ? "default" : "outline"}
                onClick={() => {
                  setMode("to-unicode");
                  setOutput("");
                }}
              >
                Text → Unicode
              </Button>
              <Button
                variant={mode === "from-unicode" ? "default" : "outline"}
                onClick={() => {
                  setMode("from-unicode");
                  setOutput("");
                }}
              >
                Unicode → Text
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {mode === "to-unicode" ? "Text Input" : "Unicode Input"}
            </CardTitle>
            <CardDescription>
              {mode === "to-unicode"
                ? "Enter text to convert"
                : "Enter Unicode codes (U+XXXX)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "to-unicode"
                  ? "Enter text..."
                  : "U+0048 U+0065 U+006C..."
              }
              className="w-full min-h-[300px] rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>
                  {mode === "to-unicode" ? "Unicode Output" : "Text Output"}
                </CardTitle>
                <CardDescription>Result</CardDescription>
              </div>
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
              className="w-full min-h-[300px] rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

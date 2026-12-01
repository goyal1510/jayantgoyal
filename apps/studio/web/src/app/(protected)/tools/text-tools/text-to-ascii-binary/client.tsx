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
import { Copy } from "lucide-react";

function textToBinary(text: string): string {
  return text
    .split("")
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, "0"))
    .join(" ");
}

function binaryToText(binary: string): string {
  return binary
    .split(/\s+/)
    .map((bin) => {
      try {
        return String.fromCharCode(parseInt(bin, 2));
      } catch {
        return "";
      }
    })
    .join("");
}

export default function TextToASCIIBinaryClient() {
  const [mode, setMode] = React.useState<"to-binary" | "from-binary">(
    "to-binary",
  );
  const [input, setInput] = React.useState("");
  const [output, setOutput] = React.useState("");

  React.useEffect(() => {
    if (!input.trim()) {
      setOutput("");
      return;
    }

    try {
      if (mode === "to-binary") {
        setOutput(textToBinary(input));
      } else {
        setOutput(binaryToText(input));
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
                variant={mode === "to-binary" ? "default" : "outline"}
                onClick={() => {
                  setMode("to-binary");
                  setOutput("");
                }}
              >
                Text → Binary
              </Button>
              <Button
                variant={mode === "from-binary" ? "default" : "outline"}
                onClick={() => {
                  setMode("from-binary");
                  setOutput("");
                }}
              >
                Binary → Text
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {mode === "to-binary" ? "Text Input" : "Binary Input"}
            </CardTitle>
            <CardDescription>
              {mode === "to-binary"
                ? "Enter text to convert"
                : "Enter binary (8-bit groups)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "to-binary"
                  ? "Enter text..."
                  : "01001000 01100101 01101100..."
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
                  {mode === "to-binary" ? "Binary Output" : "Text Output"}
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

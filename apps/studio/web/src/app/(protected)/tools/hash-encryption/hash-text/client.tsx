"use client";
import { Textarea } from "@jayantgoyal/web-ui/textarea";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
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
import { Label } from "@jayantgoyal/web-ui/label";
import { Copy } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";

async function hashText(text: string, algorithm: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);

  switch (algorithm) {
    case "SHA-256": {
      const hash256 = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(hash256))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    case "SHA-384": {
      const hash384 = await crypto.subtle.digest("SHA-384", data);
      return Array.from(new Uint8Array(hash384))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    case "SHA-512": {
      const hash512 = await crypto.subtle.digest("SHA-512", data);
      return Array.from(new Uint8Array(hash512))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    case "SHA-1": {
      const hash1 = await crypto.subtle.digest("SHA-1", data);
      return Array.from(new Uint8Array(hash1))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    default:
      throw new Error("Unsupported algorithm");
  }
}

export default function HashTextClient() {
  const [input, setInput] = React.useState("");
  const [algorithm, setAlgorithm] = React.useState("SHA-256");
  const [hashed, setHashed] = React.useState("");
  const [isHashing, setIsHashing] = React.useState(false);

  const algorithms = [
    { value: "SHA-1", label: "SHA-1" },
    { value: "SHA-256", label: "SHA-256" },
    { value: "SHA-384", label: "SHA-384" },
    { value: "SHA-512", label: "SHA-512" },
  ];

  const performHash = React.useCallback(async () => {
    if (!input.trim()) {
      setHashed("");
      return;
    }

    setIsHashing(true);
    try {
      const result = await hashText(input, algorithm);
      setHashed(result);
    } catch {
      toast.error("Failed to hash text");
      setHashed("");
    } finally {
      setIsHashing(false);
    }
  }, [input, algorithm]);

  React.useEffect(() => {
    performHash();
  }, [performHash]);

  const copyToClipboard = () => {
    void copyToolText(hashed, "Hash copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Input</CardTitle>
            <CardDescription>Enter text to hash</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="algorithm">Hash Algorithm</Label>
              <SelectField
                id="algorithm"
                value={algorithm}
                onValueChange={(value) => setAlgorithm(value)}
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                {algorithms.map((alg) => (
                  <option key={alg.value} value={alg.value}>
                    {alg.label}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="space-y-2">
              <Label htmlFor="input">Text to Hash</Label>
              <Textarea
                id="input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter text to hash..."
                className="w-full min-h-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hashed Output</CardTitle>
            <CardDescription>Hash result</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Hash ({algorithm})</Label>
              <div className="flex gap-2">
                <Input value={hashed} readOnly className="font-mono text-sm" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyToClipboard}
                  disabled={!hashed || isHashing}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {hashed && (
              <div className="text-sm text-muted-foreground">
                <p>Length: {hashed.length} characters</p>
                <p>Algorithm: {algorithm}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

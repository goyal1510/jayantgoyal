"use client";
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
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { Copy } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { parseJWT } from "@/lib/tools/jwt-parser";

export default function JWTParserClient() {
  const [input, setInput] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const result = React.useMemo(() => {
    if (!input.trim()) return { parsed: null, error: "" };
    try {
      return { parsed: parseJWT(input), error: "" };
    } catch (error) {
      return {
        parsed: null,
        error:
          error instanceof Error ? error.message : "Unable to decode token.",
      };
    }
  }, [input]);

  const copyToClipboard = async (text: string) => {
    try {
      await void copyToolText(text, "Copied to clipboard");
    } catch {
      toast.error("Unable to copy. Select the output and copy it manually.");
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-2 rounded-lg border p-4 text-sm">
        <p className="font-medium">Decode only — signature not verified</p>
        <p className="text-muted-foreground">
          Decoded claims are untrusted. This tool does not check the signature,
          issuer, audience, or whether the token has expired.
        </p>
        <p id="jwt-privacy" className="text-muted-foreground">
          Token contents stay in this page’s memory and are not sent to a server
          or saved in browser storage. Clear the input when finished.
        </p>
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>JWT Token</CardTitle>
              <CardDescription>
                Paste a three-part token to inspect its header and payload.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={!input}
              onClick={() => {
                setInput("");
                inputRef.current?.focus();
              }}
            >
              Clear token
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="jwt-input">Token to decode</Label>
          <Textarea
            ref={inputRef}
            id="jwt-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="header.payload.signature"
            className="min-h-32 break-all font-mono"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(result.error)}
            aria-describedby={`jwt-privacy${result.error ? " jwt-error" : ""}`}
          />
          <div aria-live="polite" aria-atomic="true">
            {result.error && (
              <p id="jwt-error" className="text-sm text-destructive">
                {result.error}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {result.parsed ? (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            Header and payload decoded. Signature not verified.
            {result.parsed.header.alg === "none" &&
              " This token declares alg: none and has no signature."}
          </p>
          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            {(["header", "payload"] as const).map((section) => {
              const title = section === "header" ? "Header" : "Payload";
              const text = JSON.stringify(result.parsed[section], null, 2);
              return (
                <Card key={section} className="min-w-0">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <CardTitle>{title}</CardTitle>
                      <Button
                        variant="outline"
                        className="min-h-11"
                        onClick={() => void copyToClipboard(text)}
                        aria-label={`Copy decoded ${section}`}
                      >
                        <Copy className="size-4" aria-hidden="true" />
                        Copy
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Label htmlFor={`jwt-${section}`}>Decoded {section}</Label>
                    <Textarea
                      id={`jwt-${section}`}
                      value={text}
                      readOnly
                      spellCheck={false}
                      className="min-h-64 font-mono"
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {result.error
            ? "Fix the token above to see decoded output."
            : "Decoded header and payload will appear here."}
        </p>
      )}
    </div>
  );
}

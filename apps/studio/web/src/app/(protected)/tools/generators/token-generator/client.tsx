"use client";

import { Checkbox } from "@jayantgoyal/web-ui/checkbox";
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
import { Copy, RefreshCw, CopyCheck } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";

export default function TokenGeneratorClient() {
  const [length, setLength] = React.useState(12);
  const [includeUppercase, setIncludeUppercase] = React.useState(true);
  const [includeLowercase, setIncludeLowercase] = React.useState(true);
  const [includeNumbers, setIncludeNumbers] = React.useState(true);
  const [includeSymbols, setIncludeSymbols] = React.useState(false);
  const [customChars, setCustomChars] = React.useState("");
  const [tokenCount, setTokenCount] = React.useState(1);
  const [tokens, setTokens] = React.useState<string[]>([]);

  const generateSingleToken = React.useCallback(
    (charset: string): string => {
      let result = "";
      const array = new Uint8Array(length);
      crypto.getRandomValues(array);

      for (let i = 0; i < length; i++) {
        const byte = array[i] ?? 0;
        result += charset[byte % charset.length];
      }

      return result;
    },
    [length],
  );

  const generateToken = React.useCallback(() => {
    let charset = "";

    if (includeUppercase) charset += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (includeLowercase) charset += "abcdefghijklmnopqrstuvwxyz";
    if (includeNumbers) charset += "0123456789";
    if (includeSymbols) charset += "!@#$%^&*()_+-=[]{}|;:,.<>?";
    if (customChars) charset += customChars;

    if (!charset) {
      toast.error("Please select at least one character set");
      return;
    }

    const generatedTokens: string[] = [];
    for (let i = 0; i < tokenCount; i++) {
      generatedTokens.push(generateSingleToken(charset));
    }

    setTokens(generatedTokens);
  }, [
    includeUppercase,
    includeLowercase,
    includeNumbers,
    includeSymbols,
    customChars,
    tokenCount,
    generateSingleToken,
  ]);

  React.useEffect(() => {
    generateToken();
  }, [generateToken]);

  const copyToClipboard = (token: string) => {
    void copyToolText(token, "Token copied to clipboard");
  };

  const copyAllToClipboard = () => {
    if (tokens.length === 0) return;
    const allTokens = tokens.join("\n");
    void copyToolText(
      allTokens,
      `${tokens.length} token${tokens.length > 1 ? "s" : ""} copied to clipboard`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Options</CardTitle>
            <CardDescription>
              Configure your token generation settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="length">Length</Label>
              <Input
                id="length"
                type="number"
                min="1"
                max="1000"
                value={length}
                onChange={(e) =>
                  setLength(
                    Math.max(1, Math.min(1000, parseInt(e.target.value) || 1)),
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tokenCount">Number of Passwords</Label>
              <Input
                id="tokenCount"
                type="number"
                min="1"
                max="100"
                value={tokenCount}
                onChange={(e) =>
                  setTokenCount(
                    Math.max(1, Math.min(100, parseInt(e.target.value) || 1)),
                  )
                }
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="uppercase"
                  checked={includeUppercase}
                  onCheckedChange={(checked) =>
                    setIncludeUppercase(checked === true)
                  }
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="uppercase" className="cursor-pointer">
                  Uppercase letters (A-Z)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="lowercase"
                  checked={includeLowercase}
                  onCheckedChange={(checked) =>
                    setIncludeLowercase(checked === true)
                  }
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="lowercase" className="cursor-pointer">
                  Lowercase letters (a-z)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="numbers"
                  checked={includeNumbers}
                  onCheckedChange={(checked) =>
                    setIncludeNumbers(checked === true)
                  }
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="numbers" className="cursor-pointer">
                  Numbers (0-9)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="symbols"
                  checked={includeSymbols}
                  onCheckedChange={(checked) =>
                    setIncludeSymbols(checked === true)
                  }
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="symbols" className="cursor-pointer">
                  Symbols (!@#$%...)
                </Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom">Custom Characters (optional)</Label>
              <Input
                id="custom"
                placeholder="Enter custom characters to include"
                value={customChars}
                onChange={(e) => setCustomChars(e.target.value)}
              />
            </div>

            <Button onClick={generateToken} className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Generate New Token
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generated Tokens</CardTitle>
                <CardDescription>
                  {tokens.length > 0
                    ? `${tokens.length} token${tokens.length > 1 ? "s" : ""} generated`
                    : "Your secure random tokens"}
                </CardDescription>
              </div>
              {tokens.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyAllToClipboard}
                >
                  <CopyCheck className="h-4 w-4 mr-2" />
                  Copy All
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {tokens.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <p>Click &quot;Generate New Token&quot; to create tokens</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tokens.map((token, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground w-12">
                        #{index + 1}
                      </Label>
                      <div className="flex gap-2 flex-1">
                        <Input
                          value={token}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(token)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="text-sm text-muted-foreground pt-2 border-t">
                  <p>Length: {length} characters per token</p>
                  <p>
                    Entropy: ~
                    {Math.round(
                      length *
                        Math.log2(
                          (includeUppercase ? 26 : 0) +
                            (includeLowercase ? 26 : 0) +
                            (includeNumbers ? 10 : 0) +
                            (includeSymbols ? 20 : 0) +
                            customChars.length,
                        ),
                    )}{" "}
                    bits per token
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

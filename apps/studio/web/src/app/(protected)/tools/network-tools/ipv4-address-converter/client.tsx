"use client";
import { convertIP } from "@/lib/tools/ipv4";
import { copyToolText } from "@/lib/tools/clipboard";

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
import { Copy } from "lucide-react";

export default function IPv4AddressConverterClient() {
  const [input, setInput] = React.useState("");
  const converted = React.useMemo(
    () => (input ? convertIP(input) : null),
    [input],
  );

  const copyToClipboard = (text: string) => {
    void copyToolText(text, "Copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>IPv4 Address</CardTitle>
          <CardDescription>Enter IP address to convert</CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="192.168.1.1"
            className="font-mono"
          />
        </CardContent>
      </Card>

      {converted ? (
        <Card>
          <CardHeader>
            <CardTitle>Converted Formats</CardTitle>
            <CardDescription>All representations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Dotted Decimal</Label>
              <div className="flex gap-2">
                <Input
                  value={converted.dottedDecimal}
                  readOnly
                  className="font-mono"
                />
                <button
                  onClick={() => copyToClipboard(converted.dottedDecimal)}
                  className="cursor-pointer px-3 border rounded-md hover:bg-accent"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Decimal</Label>
              <div className="flex gap-2">
                <Input
                  value={converted.decimal.toString()}
                  readOnly
                  className="font-mono"
                />
                <button
                  onClick={() => copyToClipboard(converted.decimal.toString())}
                  className="cursor-pointer px-3 border rounded-md hover:bg-accent"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Binary</Label>
              <div className="flex gap-2">
                <Input
                  value={converted.binary}
                  readOnly
                  className="font-mono"
                />
                <button
                  onClick={() => copyToClipboard(converted.binary)}
                  className="cursor-pointer px-3 border rounded-md hover:bg-accent"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Hexadecimal</Label>
              <div className="flex gap-2">
                <Input value={converted.hex} readOnly className="font-mono" />
                <button
                  onClick={() => copyToClipboard(converted.hex)}
                  className="cursor-pointer px-3 border rounded-md hover:bg-accent"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : input ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">Invalid IP address</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

"use client";
import { parseCIDR } from "@/lib/tools/ipv4";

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

export default function IPv4SubnetCalculatorClient() {
  const [input, setInput] = React.useState("");
  const parsed = React.useMemo(
    () => (input ? parseCIDR(input) : null),
    [input],
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>CIDR Block</CardTitle>
          <CardDescription>
            Enter CIDR notation (e.g., 192.168.1.0/24)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="192.168.1.0/24"
            className="font-mono"
          />
        </CardContent>
      </Card>

      {parsed ? (
        <Card>
          <CardHeader>
            <CardTitle>Subnet Information</CardTitle>
            <CardDescription>Calculated subnet details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Network Address</Label>
                <p className="font-mono font-semibold">{parsed.network}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">
                  Broadcast Address
                </Label>
                <p className="font-mono font-semibold">{parsed.broadcast}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Subnet Mask</Label>
                <p className="font-mono">{parsed.subnetMask}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Prefix Length</Label>
                <p className="font-mono">/{parsed.prefixLength}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">First Host</Label>
                <p className="font-mono">{parsed.firstHost}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Last Host</Label>
                <p className="font-mono">{parsed.lastHost}</p>
              </div>
              <div className="col-span-2">
                <Label className="text-muted-foreground">Usable Hosts</Label>
                <p className="font-semibold text-lg">
                  {parsed.hostCount.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : input ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">Invalid CIDR notation</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

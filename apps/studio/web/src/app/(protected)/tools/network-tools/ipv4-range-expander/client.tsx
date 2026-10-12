"use client";
import { expandRange } from "@/lib/tools/ipv4";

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

export default function IPv4RangeExpanderClient() {
  const [startIP, setStartIP] = React.useState("");
  const [endIP, setEndIP] = React.useState("");
  const expanded = React.useMemo(() => {
    if (!startIP || !endIP) return null;
    return expandRange(startIP, endIP);
  }, [startIP, endIP]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>IP Range</CardTitle>
          <CardDescription>Enter start and end IP addresses</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start">Start IP</Label>
              <Input
                id="start"
                value={startIP}
                onChange={(e) => setStartIP(e.target.value)}
                placeholder="192.168.1.1"
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">End IP</Label>
              <Input
                id="end"
                value={endIP}
                onChange={(e) => setEndIP(e.target.value)}
                placeholder="192.168.1.100"
                className="font-mono"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {expanded ? (
        <Card>
          <CardHeader>
            <CardTitle>Subnet Information</CardTitle>
            <CardDescription>Calculated subnet for the range</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Network Address</Label>
                <p className="font-mono font-semibold">{expanded.network}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">
                  Broadcast Address
                </Label>
                <p className="font-mono font-semibold">{expanded.broadcast}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">CIDR Notation</Label>
                <p className="font-mono font-semibold">{expanded.cidr}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Host Count</Label>
                <p className="font-semibold">
                  {expanded.hostCount.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : startIP && endIP ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">Invalid IP range</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

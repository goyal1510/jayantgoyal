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
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Copy } from "lucide-react";

function generateSVGPlaceholder(
  width: number,
  height: number,
  text?: string,
): string {
  const displayText = (text || `${width}x${height}`).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char]!,
  );
  return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#f3f4f6"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="14" fill="#6b7280" text-anchor="middle" dominant-baseline="middle">${displayText}</text>
</svg>`;
}

export default function SVGPlaceholderGeneratorClient() {
  const [width, setWidth] = React.useState(300);
  const [height, setHeight] = React.useState(200);
  const [text, setText] = React.useState("");
  const [svg, setSvg] = React.useState("");

  React.useEffect(() => {
    setSvg(generateSVGPlaceholder(width, height, text || undefined));
  }, [width, height, text]);

  const copyToClipboard = () => {
    void copyToolText(svg, "SVG copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Options</CardTitle>
          <CardDescription>Configure placeholder</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="width">Width</Label>
              <Input
                id="width"
                type="number"
                min="1"
                max="2000"
                value={width}
                onChange={(e) =>
                  setWidth(Math.max(1, parseInt(e.target.value) || 1))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height</Label>
              <Input
                id="height"
                type="number"
                min="1"
                max="2000"
                value={height}
                onChange={(e) =>
                  setHeight(Math.max(1, parseInt(e.target.value) || 1))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="text">Custom Text (optional)</Label>
            <Input
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Leave empty for dimensions"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>SVG Placeholder</CardTitle>
            <Button variant="outline" onClick={copyToClipboard}>
              <Copy className="h-4 w-4 mr-2" />
              Copy SVG
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-center border rounded p-4 bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
              alt="SVG placeholder preview"
              className="max-w-full"
            />
          </div>
          <Textarea
            value={svg}
            readOnly
            className="w-full min-h-[150px] rounded-md border border-input bg-transparent px-3 py-2 text-xs font-mono"
          />
        </CardContent>
      </Card>
    </div>
  );
}

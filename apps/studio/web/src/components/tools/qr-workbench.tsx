"use client";

import { Checkbox } from "@jayantgoyal/web-ui/checkbox";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { wifiPayload } from "@/lib/tools/qr";

/** Generates QR pixels locally; passwords never enter URLs or persistent storage. */
export function QrWorkbench({
  initialMode = "text",
}: {
  initialMode?: "text" | "wifi";
}) {
  const [mode, setMode] = useState(initialMode);
  const [text, setText] = useState("");
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [hidden, setHidden] = useState(false);
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const payload =
    mode === "text"
      ? text
      : ssid.trim()
        ? wifiPayload(ssid, password, security, hidden)
        : "";
  useEffect(() => {
    let active = true;
    setImage("");
    setError("");
    setPending(!!payload);
    const timer = setTimeout(() => {
      if (!payload) return;
      void QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: "M",
      })
        .then((url) => {
          if (active) setImage(url);
        })
        .catch(() => {
          if (active)
            setError("Unable to encode this input. Try a shorter value.");
        })
        .finally(() => {
          if (active) setPending(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [payload]);
  return (
    <div className="min-w-0 space-y-5">
      <p className="text-sm text-muted-foreground">
        QR codes are generated on this device. Input and Wi-Fi credentials are
        never uploaded or saved.
      </p>
      <div className="flex flex-wrap gap-2">
        {(["text", "wifi"] as const).map((value) => (
          <Button
            key={value}
            className="min-h-11"
            variant={mode === value ? "default" : "outline"}
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
          >
            {value === "text" ? "Text / URL" : "Wi-Fi"}
          </Button>
        ))}
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setText("");
            setSsid("");
            setPassword("");
          }}
        >
          Clear
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {mode === "text" ? (
            <>
              <Label htmlFor="qr-text">Text or URL</Label>
              <Textarea
                id="qr-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2500}
                autoComplete="off"
                className="min-h-40"
              />
            </>
          ) : (
            <>
              <Label htmlFor="qr-ssid">Network name</Label>
              <Input
                id="qr-ssid"
                value={ssid}
                maxLength={32}
                onChange={(e) => setSsid(e.target.value)}
                autoComplete="off"
              />
              <Label htmlFor="qr-security">Security</Label>
              <SelectField
                id="qr-security"
                value={security}
                onValueChange={(value) => setSecurity(value as typeof security)}
                className="min-h-11 w-full rounded-md border bg-background p-2"
              >
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">No password</option>
              </SelectField>
              {security !== "nopass" && (
                <>
                  <Label htmlFor="qr-password">Network password</Label>
                  <Input
                    id="qr-password"
                    type="password"
                    value={password}
                    maxLength={128}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="off"
                  />
                </>
              )}
              <label className="flex min-h-11 items-center gap-2">
                <Checkbox
                  checked={hidden}
                  onCheckedChange={(checked) => setHidden(checked === true)}
                />
                Hidden network
              </label>
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-4">
          <p role="status" className="text-sm text-muted-foreground">
            {error ||
              (pending
                ? "Generating…"
                : !image
                  ? "Enter input to generate a QR code."
                  : "QR code ready.")}
          </p>
          {image && (
            <>
              {/* Local data URL only; Next image optimization is unnecessary. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                width={320}
                height={320}
                alt="Generated QR code"
                className="max-w-full"
              />
              <Button asChild>
                <a
                  href={image}
                  download={mode === "wifi" ? "wifi-qr.png" : "qr.png"}
                >
                  Download PNG
                </a>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

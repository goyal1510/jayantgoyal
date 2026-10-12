/** Encodes reserved characters in the Wi-Fi QR payload without external I/O. */
export function wifiPayload(
  ssid: string,
  password: string,
  security: "WPA" | "WEP" | "nopass",
  hidden: boolean,
): string {
  const escape = (value: string) =>
    value.replace(/[\\;,:"]/g, (char) => `\\${char}`);
  if (!ssid.trim()) throw new Error("Enter a network name.");
  return `WIFI:T:${security};S:${escape(ssid)};P:${security === "nopass" ? "" : escape(password)};H:${hidden};;`;
}

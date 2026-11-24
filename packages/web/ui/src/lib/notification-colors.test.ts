import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

function luminance(hex: string) {
  const rgb = hex.match(/.{2}/g)!.map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0]! * 0.2126 + rgb[1]! * 0.7152 + rgb[2]! * 0.0722;
}

it("keeps every notification text color readable in light and dark themes", () => {
  const css = readFileSync(
    new URL("../styles/notifications.css", import.meta.url),
    "utf8",
  );
  for (const tone of ["success", "info", "warning", "error", "neutral"]) {
    const backgrounds = [
      ...css.matchAll(
        new RegExp(`--notification-${tone}-bg: #([a-f0-9]{6})`, "g"),
      ),
    ];
    const texts = [
      ...css.matchAll(
        new RegExp(`--notification-${tone}-text: #([a-f0-9]{6})`, "g"),
      ),
    ];
    expect(backgrounds).toHaveLength(2);
    expect(texts).toHaveLength(2);
    backgrounds.forEach((background, index) => {
      const values = [
        luminance(background[1]!),
        luminance(texts[index]![1]!),
      ].sort((a, b) => b - a);
      expect(
        (values[0]! + 0.05) / (values[1]! + 0.05),
        `${tone} theme ${index}`,
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});

"use client";

import { toast } from "@jayantgoyal/web-ui/sonner";

/** Reports success only after the browser accepts the clipboard write. */
export async function copyToolText(
  text: string,
  message = "Copied to clipboard",
) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Unable to copy. Select the output and copy it manually.");
  }
}

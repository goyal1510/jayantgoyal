"use client";

import type { ComponentProps, CSSProperties } from "react";
import {
  CircleCheck,
  Info,
  LoaderCircle,
  OctagonX,
  TriangleAlert,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";
import { cn } from "../lib/utils";
import { NOTIFICATION_DURATION } from "../lib/notifications";
import "../styles/notifications.css";

type ToasterProps = Omit<ComponentProps<typeof Sonner>, "icons" | "richColors">;
const semanticStyle = {
  ...Object.fromEntries(
    ["success", "info", "warning", "error"].flatMap((tone) =>
      ["bg", "border", "text"].map((token) => [
        `--${tone}-${token}`,
        `var(--notification-${tone}-${token})`,
      ]),
    ),
  ),
  "--normal-bg": "var(--notification-neutral-bg)",
  "--normal-border": "var(--notification-neutral-border)",
  "--normal-text": "var(--notification-neutral-text)",
} as CSSProperties;

/** Shared placement, timing, icons and semantic colors for every product's notifications. */
function Toaster({ toastOptions, className, style, ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();
  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="top-right"
      offset={{ top: 64, right: 16 }}
      mobileOffset={{ top: 64, right: 16, left: 16 }}
      duration={NOTIFICATION_DURATION.default}
      visibleToasts={3}
      closeButton
      {...props}
      richColors
      className={cn("application-toaster", className)}
      style={{ ...style, ...semanticStyle }}
      icons={{
        success: <CircleCheck aria-hidden="true" size={16} />,
        info: <Info aria-hidden="true" size={16} />,
        warning: <TriangleAlert aria-hidden="true" size={16} />,
        error: <OctagonX aria-hidden="true" size={16} />,
        loading: (
          <LoaderCircle
            aria-hidden="true"
            size={16}
            className="animate-spin motion-reduce:animate-none"
          />
        ),
        close: <X aria-hidden="true" size={16} />,
      }}
      toastOptions={{
        ...toastOptions,
        classNames: {
          ...toastOptions?.classNames,
          toast: cn("application-toast", toastOptions?.classNames?.toast),
        },
      }}
    />
  );
}
export { Toaster };
export { toast } from "../lib/notifications";
export { useSonner } from "sonner";
